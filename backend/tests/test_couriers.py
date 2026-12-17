"""Couriers: accounts, permissions, manual and automatic dispatch, courier app."""

from datetime import timedelta
from importlib import import_module
from types import SimpleNamespace

import pytest
from django.apps import apps
from django.db import connection
from django.utils import timezone
from rest_framework.test import APIClient

from apps.accounts.models import User
from apps.delivery.models import Courier, DeliveryZone
from apps.orders.dispatch import courier_deliver, courier_pickup, pick_courier
from apps.orders.models import Order, OrderEvent, OrderStatus
from apps.orders.pricing import ItemRequest
from apps.orders.services import CustomerDetails, change_order_status, create_order
from tests.conftest import PASSWORD

pytestmark = pytest.mark.django_db


def make_courier(email, zones=(), on_duty=True, **extra) -> Courier:
    user = User.objects.create_user(
        email=email, password=PASSWORD, role=User.Role.COURIER, first_name=email.split("@")[0]
    )
    courier = Courier.objects.create(user=user, is_on_duty=on_duty, phone="0611111111", **extra)
    courier.zones.set(zones)
    return courier


def client_for(user) -> APIClient:
    client = APIClient()
    client.force_login(user)
    return client


def place_delivery(product, zone) -> Order:
    return create_order(
        order_type="delivery",
        items=[ItemRequest(product.pk, quantity=2)],
        customer=CustomerDetails(
            name="Sara", phone="+212612345678", delivery_address="1 rue X", city="Casablanca"
        ),
        delivery_zone_id=zone.pk,
        language="fr",
    )


@pytest.fixture
def other_zone(db) -> DeliveryZone:
    return DeliveryZone.objects.create(name_fr="Anfa", delivery_fee="20.00")


# --- Accounts and permissions -------------------------------------------------------


def test_courier_can_log_in_but_not_use_the_admin(api_client, zone):
    courier = make_courier("rider@example.com", [zone])

    login = api_client.post(
        "/api/auth/login/", {"email": "rider@example.com", "password": PASSWORD}, format="json"
    )
    assert login.status_code == 200
    assert login.json()["is_courier"] is True

    client = client_for(courier.user)
    assert client.get("/api/admin/orders/").status_code == 403
    assert client.get("/api/admin/dashboard/").status_code == 403
    assert client.get("/api/courier/me/").status_code == 200


def test_staff_cannot_use_the_courier_app(manager_client):
    assert manager_client.get("/api/courier/orders/").status_code == 403


def test_admin_creates_updates_and_deletes_a_courier(manager_client, zone, other_zone):
    created = manager_client.post(
        "/api/admin/couriers/",
        {
            "email": "New.Rider@Example.com",
            "first_name": "Youssef",
            "phone": "0611111111",
            "password": "a-strong-courier-pass",
            "zones": [zone.pk],
        },
        format="json",
    )
    assert created.status_code == 201, created.json()
    body = created.json()
    assert body["email"] == "new.rider@example.com"
    assert "password" not in body
    user = User.objects.get(email="new.rider@example.com")
    assert user.role == User.Role.COURIER
    assert not user.is_staff
    assert user.check_password("a-strong-courier-pass")

    courier_id = body["id"]
    updated = manager_client.patch(
        f"/api/admin/couriers/{courier_id}/",
        {"zones": [zone.pk, other_zone.pk], "is_active": False},
        format="json",
    )
    assert updated.status_code == 200
    assert sorted(updated.json()["zones"]) == sorted([zone.pk, other_zone.pk])
    assert updated.json()["is_active"] is False

    assert manager_client.delete(f"/api/admin/couriers/{courier_id}/").status_code == 204
    assert not User.objects.filter(email="new.rider@example.com").exists()


def test_new_courier_requires_password_and_unique_email(manager_client, admin_user):
    missing = manager_client.post("/api/admin/couriers/", {"email": "x@example.com"}, format="json")
    assert "password" in missing.json()["error"]["details"]

    taken = manager_client.post(
        "/api/admin/couriers/",
        {"email": "OWNER@example.com", "password": "a-strong-courier-pass"},
        format="json",
    )
    assert "email" in taken.json()["error"]["details"]


# --- Dispatch ---------------------------------------------------------------------


def test_auto_assign_on_confirmation_picks_least_busy_courier_of_the_zone(
    restaurant, burger, zone, other_zone
):
    busy = make_courier("busy@example.com", [zone])
    free = make_courier("free@example.com", [zone])
    make_courier("elsewhere@example.com", [other_zone])
    make_courier("off@example.com", [zone], on_duty=False)
    previous = place_delivery(burger, zone)
    previous.courier = busy
    previous.status = OrderStatus.CONFIRMED
    previous.save()

    order = change_order_status(place_delivery(burger, zone), OrderStatus.CONFIRMED)

    assert order.courier == free
    assert order.assigned_at is not None


def test_ties_go_to_the_courier_waiting_longest(restaurant, burger, zone):
    recent = make_courier("recent@example.com", [zone], last_assigned_at=timezone.now())
    waiting = make_courier(
        "waiting@example.com", [zone], last_assigned_at=timezone.now() - timedelta(hours=2)
    )
    assert pick_courier(place_delivery(burger, zone)) == waiting
    assert recent != waiting


def test_auto_assign_can_be_disabled(restaurant, burger, zone):
    restaurant.auto_assign_couriers = False
    restaurant.save()
    make_courier("rider@example.com", [zone])

    order = change_order_status(place_delivery(burger, zone), OrderStatus.CONFIRMED)

    assert order.courier is None


def test_no_courier_for_the_zone_leaves_the_order_unassigned(restaurant, burger, zone, other_zone):
    make_courier("elsewhere@example.com", [other_zone])

    order = change_order_status(place_delivery(burger, zone), OrderStatus.CONFIRMED)

    assert order.courier is None


def test_manual_assignment_and_auto_assign_endpoint(manager_client, restaurant, burger, zone):
    restaurant.auto_assign_couriers = False
    restaurant.save()
    rider = make_courier("rider@example.com", [zone])
    order = place_delivery(burger, zone)

    assigned = manager_client.patch(
        f"/api/admin/orders/{order.pk}/courier/", {"courier": rider.pk}, format="json"
    )
    assert assigned.status_code == 200
    assert assigned.json()["courier_name"] == "rider"

    unassigned = manager_client.patch(
        f"/api/admin/orders/{order.pk}/courier/", {"courier": None}, format="json"
    )
    assert unassigned.json()["courier"] is None

    auto = manager_client.post(f"/api/admin/orders/{order.pk}/auto-assign/")
    assert auto.status_code == 200
    assert auto.json()["courier"] == rider.pk

    listed = manager_client.get("/api/admin/orders/", {"unassigned": "true"}).json()
    assert listed["count"] == 0


def test_auto_assign_without_available_courier_returns_409(
    manager_client, restaurant, burger, zone
):
    order = place_delivery(burger, zone)

    response = manager_client.post(f"/api/admin/orders/{order.pk}/auto-assign/")

    assert response.status_code == 409
    assert response.json()["error"]["code"] == "no_courier_available"


def test_pickup_orders_cannot_get_a_courier(manager_client, restaurant, burger, zone):
    rider = make_courier("rider@example.com", [zone])
    order = create_order(
        order_type="pickup",
        items=[ItemRequest(burger.pk, quantity=1)],
        customer=CustomerDetails(name="Sara", phone="+212612345678"),
        language="fr",
    )

    response = manager_client.patch(
        f"/api/admin/orders/{order.pk}/courier/", {"courier": rider.pk}, format="json"
    )

    assert response.status_code == 409
    assert response.json()["error"]["code"] == "not_a_delivery"


# --- Courier app -------------------------------------------------------------------


def test_courier_sees_only_their_orders_and_delivers_them(restaurant, burger, zone):
    rider = make_courier("rider@example.com", [zone])
    other = make_courier("other@example.com", [zone])
    mine = change_order_status(place_delivery(burger, zone), OrderStatus.CONFIRMED)
    assert mine.courier == rider  # first on-duty courier of the zone
    theirs = place_delivery(burger, zone)
    theirs.courier = other
    theirs.status = OrderStatus.CONFIRMED
    theirs.save()
    client = client_for(rider.user)

    active = client.get("/api/courier/orders/").json()
    assert [order["reference"] for order in active] == [mine.reference]
    assert client.get(f"/api/courier/orders/{theirs.pk}/").status_code == 404

    deliver_too_early = client.post(f"/api/courier/orders/{mine.pk}/deliver/")
    assert deliver_too_early.status_code == 409

    picked = client.post(f"/api/courier/orders/{mine.pk}/pickup/")
    assert picked.status_code == 200
    assert picked.json()["status"] == "out_for_delivery"
    assert picked.json()["picked_up_at"]

    delivered = client.post(f"/api/courier/orders/{mine.pk}/deliver/")
    assert delivered.json()["status"] == "delivered"  # the restaurant closes it
    assert delivered.json()["delivered_at"] == delivered.json()["ended_at"]
    assert client.get("/api/courier/orders/").json() == []
    assert [o["reference"] for o in client.get("/api/courier/orders/?scope=done").json()] == [
        mine.reference
    ]


def test_the_restaurant_closes_a_delivered_order_and_sees_its_history(
    manager_client, restaurant, burger, zone
):
    rider = make_courier("rider@example.com", [zone])
    order = place_delivery(burger, zone)
    admin_url = f"/api/admin/orders/{order.pk}"
    manager_client.patch(f"{admin_url}/status/", {"status": "confirmed"}, format="json")
    client = client_for(rider.user)
    client.post(f"/api/courier/orders/{order.pk}/pickup/")
    client.post(f"/api/courier/orders/{order.pk}/deliver/")

    reassign = manager_client.patch(f"{admin_url}/courier/", {"courier": None}, format="json")
    assert reassign.json()["error"]["code"] == "order_closed"

    closed = manager_client.patch(f"{admin_url}/status/", {"status": "completed"}, format="json")

    assert closed.status_code == 200
    steps = [
        (event["status"] or event["courier_name"], event["actor_role"])
        for event in closed.json()["events"]
    ]
    assert steps == [
        ("pending", "customer"),
        ("confirmed", "staff"),
        ("rider", "system"),
        ("out_for_delivery", "courier"),
        ("delivered", "courier"),
        ("completed", "staff"),
    ]
    # Closing the order does not take it out of the courier's history.
    history = client.get("/api/courier/orders/?scope=done").json()
    assert [(o["reference"], o["status"]) for o in history] == [(order.reference, "completed")]


def test_courier_cancels_with_a_reason(manager_client, restaurant, burger, zone):
    rider = make_courier("rider@example.com", [zone])
    order = change_order_status(place_delivery(burger, zone), OrderStatus.CONFIRMED)
    client = client_for(rider.user)
    url = f"/api/courier/orders/{order.pk}"

    too_early = client.post(f"{url}/cancel/", {"reason": "unreachable"}, format="json")
    assert too_early.status_code == 409
    client.post(f"{url}/pickup/")
    assert client.post(f"{url}/cancel/", {}, format="json").status_code == 400
    unexplained = client.post(f"{url}/cancel/", {"reason": "other", "note": " "}, format="json")
    assert "note" in unexplained.json()["error"]["details"]

    cancelled = client.post(
        f"{url}/cancel/", {"reason": "other", "note": "Scooter en panne"}, format="json"
    )

    assert cancelled.status_code == 200
    assert cancelled.json()["status"] == "cancelled"
    assert cancelled.json()["ended_at"]
    assert client.get("/api/courier/orders/").json() == []
    assert len(client.get("/api/courier/orders/?scope=done").json()) == 1
    seen = manager_client.get(f"/api/admin/orders/{order.pk}/").json()
    assert seen["cancellation_reason"] == "other"
    assert seen["cancellation_note"] == "Scooter en panne"
    assert seen["events"][-1]["actor_role"] == "courier"
    assert seen["allowed_statuses"] == []


def test_assigning_the_same_courier_again_changes_nothing(manager_client, restaurant, burger, zone):
    rider = make_courier("rider@example.com", [zone])
    order = place_delivery(burger, zone)
    for courier in (rider.pk, rider.pk, None):
        response = manager_client.patch(
            f"/api/admin/orders/{order.pk}/courier/", {"courier": courier}, format="json"
        )

    given = [e["courier_name"] for e in response.json()["events"] if e["kind"] == "courier"]
    assert given == ["rider", ""]


def test_history_is_rebuilt_for_older_orders(restaurant, burger, zone):
    rider = make_courier("rider@example.com", [zone])
    order = change_order_status(place_delivery(burger, zone), OrderStatus.CONFIRMED)
    courier_pickup(order, rider)
    order.refresh_from_db()
    courier_deliver(order, rider)
    Order.objects.filter(pk=order.pk).update(status=OrderStatus.COMPLETED)  # as it used to be
    order.events.all().delete()

    migration = import_module("apps.orders.migrations.0007_backfill_order_history")
    migration.backfill(apps, None)
    migration.backfill(apps, None)  # running it twice adds nothing

    assert [event.status or event.courier_name for event in order.events.all()] == [
        "pending",
        "confirmed",
        "rider",
        "out_for_delivery",
        "delivered",
        "completed",
    ]


def test_rebuilt_history_can_be_locked_down_in_the_same_transaction(restaurant, burger, zone):
    """Vercel migrates and secures the tables in one transaction."""
    place_delivery(burger, zone).events.all().delete()
    migration = import_module("apps.orders.migrations.0007_backfill_order_history")
    for operation in migration.Migration.operations:
        operation.code(apps, SimpleNamespace(connection=connection))

    with connection.cursor() as cursor:
        cursor.execute("ALTER TABLE orders_orderevent ENABLE ROW LEVEL SECURITY")

    assert OrderEvent.objects.count() == 1


def test_courier_cannot_act_on_someone_elses_order(restaurant, burger, zone):
    rider = make_courier("rider@example.com", [zone], on_duty=False)
    other = make_courier("other@example.com", [zone])
    order = change_order_status(place_delivery(burger, zone), OrderStatus.CONFIRMED)
    assert order.courier == other

    response = client_for(rider.user).post(f"/api/courier/orders/{order.pk}/pickup/")

    assert response.status_code == 404


def test_courier_toggles_duty(zone):
    rider = make_courier("rider@example.com", [zone], on_duty=False)
    client = client_for(rider.user)

    response = client.patch("/api/courier/me/", {"is_on_duty": True, "phone": "000"}, format="json")

    assert response.status_code == 200
    rider.refresh_from_db()
    assert rider.is_on_duty is True
    assert rider.phone == "0611111111"  # read-only for couriers
    assert response.json()["zones"] == ["Maârif"]
