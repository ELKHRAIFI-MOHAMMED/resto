"""Promo codes: computed by the server only, enforced by the database, counted safely."""

import threading
import uuid
from datetime import timedelta
from decimal import Decimal as D

import pytest
from django.db import IntegrityError, connection
from django.urls import reverse
from django.utils import timezone

from apps.coupons.models import Coupon, DiscountType
from apps.coupons.services import CouponError, compute_discount
from apps.orders.models import Order
from apps.orders.pricing import ItemRequest
from apps.orders.services import CustomerDetails, create_order

ORDERS_URL = reverse("order-create")
QUOTE_URL = reverse("order-quote")


def _coupon(**fields) -> Coupon:
    defaults = {"code": "BIENVENUE", "discount_type": DiscountType.PERCENT, "value": D("10")}
    return Coupon.objects.create(**{**defaults, **fields})


@pytest.fixture
def payload(burger, zone):
    # 2 x 50 = 100 of items, 15 of delivery
    return {
        "order_type": "delivery",
        "delivery_zone": zone.pk,
        "customer_name": "Mohamed",
        "customer_phone": "0612345678",
        "delivery_address": "5 rue Test",
        "city": "Casablanca",
        "items": [{"product": burger.pk, "quantity": 2}],
    }


# --- Discount computation ------------------------------------------------------------


@pytest.mark.parametrize(
    ("discount_type", "value", "subtotal", "expected"),
    [
        (DiscountType.PERCENT, D("10"), D("100.00"), D("10.00")),
        (DiscountType.PERCENT, D("15"), D("33.33"), D("5.00")),  # rounded half up
        (DiscountType.PERCENT, D("100"), D("80.00"), D("80.00")),
        (DiscountType.FIXED, D("20"), D("100.00"), D("20.00")),
        (DiscountType.FIXED, D("150"), D("100.00"), D("100.00")),  # never more than the items
    ],
)
def test_compute_discount(discount_type, value, subtotal, expected):
    coupon = Coupon(code="X12", discount_type=discount_type, value=value)
    assert compute_discount(coupon, subtotal) == expected


# --- Quote ----------------------------------------------------------------------------


def test_quote_applies_a_percentage_to_the_items_only(api_client, restaurant, payload):
    _coupon(value=D("10"))

    response = api_client.post(QUOTE_URL, {**payload, "coupon_code": " bienvenue "}, format="json")

    assert response.status_code == 200
    body = response.json()
    assert body["subtotal"] == "100.00"
    assert body["delivery_fee"] == "15.00"
    assert body["discount_amount"] == "10.00"
    assert body["coupon_code"] == "BIENVENUE"
    assert body["total"] == "105.00"


def test_quote_without_code_has_no_discount(api_client, restaurant, payload):
    body = api_client.post(QUOTE_URL, payload, format="json").json()
    assert body["discount_amount"] == "0.00"
    assert body["coupon_code"] == ""
    assert body["total"] == "115.00"


def test_free_delivery_threshold_uses_the_items_before_discount(api_client, restaurant, payload):
    restaurant.free_delivery_threshold = D("100")
    restaurant.save()
    _coupon(discount_type=DiscountType.FIXED, value=D("30"))

    body = api_client.post(QUOTE_URL, {**payload, "coupon_code": "BIENVENUE"}, format="json").json()

    assert body["free_delivery_applied"] is True
    assert body["total"] == "70.00"


@pytest.mark.parametrize(
    ("fields", "code"),
    [
        ({"is_active": False}, "coupon_invalid"),
        ({"expires_at": timezone.now() - timedelta(minutes=1)}, "coupon_expired"),
        ({"starts_at": timezone.now() + timedelta(days=1)}, "coupon_not_started"),
        ({"usage_limit": 2}, "coupon_exhausted"),
        ({"minimum_order_amount": D("150")}, "coupon_minimum_not_met"),
    ],
)
def test_quote_rejects_unusable_codes(api_client, restaurant, payload, fields, code):
    coupon = _coupon(**fields)
    if fields.get("usage_limit"):
        Coupon.objects.filter(pk=coupon.pk).update(times_used=2)

    response = api_client.post(QUOTE_URL, {**payload, "coupon_code": "BIENVENUE"}, format="json")

    assert response.status_code == 400
    assert response.json()["error"]["code"] == code


def test_unknown_code_is_rejected(api_client, restaurant, payload):
    response = api_client.post(QUOTE_URL, {**payload, "coupon_code": "NOPE99"}, format="json")
    assert response.status_code == 400
    assert response.json()["error"]["code"] == "coupon_invalid"


def test_client_cannot_send_its_own_discount(api_client, restaurant, payload):
    # Unknown fields are ignored: the discount only comes from a valid code.
    body = api_client.post(QUOTE_URL, {**payload, "discount_amount": "99.00"}, format="json").json()
    assert body["discount_amount"] == "0.00"
    assert body["total"] == "115.00"


# --- Orders ----------------------------------------------------------------------------


def test_order_keeps_the_code_and_discount_and_counts_one_use(api_client, restaurant, payload):
    coupon = _coupon(discount_type=DiscountType.FIXED, value=D("25"))

    response = api_client.post(ORDERS_URL, {**payload, "coupon_code": "bienvenue"}, format="json")

    assert response.status_code == 201
    body = response.json()
    assert body["discount_amount"] == "25.00"
    assert body["coupon_code"] == "BIENVENUE"
    assert body["total"] == "90.00"
    assert "Réduction (BIENVENUE): -25 MAD" in body["whatsapp"]["message"]
    assert "TOTAL: 90 MAD" in body["whatsapp"]["message"]
    coupon.refresh_from_db()
    assert coupon.times_used == 1
    order = Order.objects.get(reference=body["reference"])
    assert order.coupon == coupon
    assert order.status == "pending"


def test_retrying_the_same_checkout_counts_the_code_once(api_client, restaurant, payload):
    coupon = _coupon(usage_limit=1)
    attempt = {**payload, "coupon_code": "BIENVENUE", "client_token": str(uuid.uuid4())}

    first = api_client.post(ORDERS_URL, attempt, format="json")
    retry = api_client.post(ORDERS_URL, attempt, format="json")

    assert first.status_code == 201
    assert retry.status_code == 200
    assert retry.json()["reference"] == first.json()["reference"]
    coupon.refresh_from_db()
    assert coupon.times_used == 1


def test_usage_limit_stops_the_next_order(api_client, restaurant, payload):
    coupon = _coupon(usage_limit=1)
    assert (
        api_client.post(ORDERS_URL, {**payload, "coupon_code": "BIENVENUE"}, format="json")
    ).status_code == 201

    response = api_client.post(ORDERS_URL, {**payload, "coupon_code": "BIENVENUE"}, format="json")

    assert response.status_code == 400
    assert response.json()["error"]["code"] == "coupon_exhausted"
    coupon.refresh_from_db()
    assert coupon.times_used == 1
    assert Order.objects.count() == 1


@pytest.mark.django_db(transaction=True)
def test_concurrent_orders_cannot_exceed_the_usage_limit(restaurant, burger):
    """Two customers submit at the same moment; the row lock lets only one through."""
    _coupon(usage_limit=1)
    barrier = threading.Barrier(2)
    results: list[str] = []

    def place_order():
        try:
            barrier.wait()
            create_order(
                order_type="pickup",
                items=[ItemRequest(burger.pk, quantity=1)],
                customer=CustomerDetails(name="Sara", phone="+212612345678"),
                language="fr",
                coupon_code="BIENVENUE",
            )
            results.append("ok")
        except CouponError as error:
            results.append(error.code)
        finally:
            connection.close()

    threads = [threading.Thread(target=place_order) for _ in range(2)]
    for thread in threads:
        thread.start()
    for thread in threads:
        thread.join()

    assert sorted(results) == ["coupon_exhausted", "ok"]
    assert Coupon.objects.get(code="BIENVENUE").times_used == 1


# --- Database constraints ------------------------------------------------------------------


@pytest.mark.parametrize(
    "fields",
    [
        {"discount_type": DiscountType.PERCENT, "value": D("120")},
        {"value": D("0")},
        {"code": "lowercase"},
        {"usage_limit": 1, "times_used": 2},
        {"starts_at": timezone.now(), "expires_at": timezone.now() - timedelta(days=1)},
    ],
)
def test_database_rejects_invalid_coupons(db, fields):
    with pytest.raises(IntegrityError):
        _coupon(**fields)


def test_database_rejects_a_total_that_ignores_the_discount(restaurant, burger):
    order = create_order(
        order_type="pickup",
        items=[ItemRequest(burger.pk, quantity=1)],
        customer=CustomerDetails(name="Sara", phone="+212612345678"),
        language="fr",
    )
    with pytest.raises(IntegrityError):
        Order.objects.filter(pk=order.pk).update(discount_amount=D("10.00"))


# --- Administration ------------------------------------------------------------------------


def test_staff_create_codes_in_capitals(manager_client):
    response = manager_client.post(
        "/api/admin/coupons/",
        {"code": "ete2026", "discount_type": "fixed", "value": "20", "usage_limit": 50},
        format="json",
    )
    assert response.status_code == 201
    assert response.json()["code"] == "ETE2026"
    assert response.json()["times_used"] == 0


@pytest.mark.parametrize(
    ("data", "field"),
    [
        ({"code": "BAD", "discount_type": "percent", "value": "150"}, "value"),
        ({"code": "a b", "discount_type": "fixed", "value": "10"}, "code"),
        (
            {
                "code": "DATES",
                "discount_type": "fixed",
                "value": "10",
                "starts_at": "2026-12-10T00:00:00Z",
                "expires_at": "2026-12-01T00:00:00Z",
            },
            "expires_at",
        ),
    ],
)
def test_admin_validation(manager_client, data, field):
    response = manager_client.post("/api/admin/coupons/", data, format="json")
    assert response.status_code == 400
    assert field in response.json()["error"]["details"]


def test_usage_limit_cannot_go_below_uses(manager_client, db):
    coupon = _coupon(usage_limit=10)
    Coupon.objects.filter(pk=coupon.pk).update(times_used=4)
    response = manager_client.patch(
        f"/api/admin/coupons/{coupon.pk}/", {"usage_limit": 3}, format="json"
    )
    assert response.status_code == 400
    assert "usage_limit" in response.json()["error"]["details"]


def test_coupons_are_not_public(api_client, db):
    _coupon()
    assert api_client.get("/api/admin/coupons/").status_code == 403
