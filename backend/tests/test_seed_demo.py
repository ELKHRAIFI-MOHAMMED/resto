"""The fictional demo restaurant: loads only in demo mode or DEBUG, and is clearly labelled."""

import pytest
from django.core.management import CommandError, call_command
from django.test import override_settings
from django.utils import timezone

from apps.categories.models import Category
from apps.coupons.models import Coupon
from apps.delivery.models import DeliveryZone
from apps.offers.models import Offer
from apps.orders.models import Order, OrderStatus
from apps.products.models import Product
from apps.restaurant.models import Restaurant

pytestmark = pytest.mark.django_db


@override_settings(DEBUG=True)
def test_seed_demo_is_idempotent():
    call_command("seed_demo", "--no-images", stdout=None)
    counts = (Category.objects.count(), Product.objects.count(), DeliveryZone.objects.count())
    call_command("seed_demo", "--no-images", stdout=None)

    assert counts == (5, 17, 5)
    assert (
        Category.objects.count(),
        Product.objects.count(),
        DeliveryZone.objects.count(),
    ) == counts
    assert Offer.objects.count() == 3
    assert set(Coupon.objects.values_list("code", flat=True)) == {"BIENVENUE", "RESTO20"}
    assert Restaurant.load().opening_hours.count() == 14


def test_demo_mode_loads_the_fictional_brand(settings, tmp_path):
    # One way of changing settings per test: mixing it with override_settings leaks.
    settings.DEMO_MODE = True
    settings.DEBUG = False
    settings.MEDIA_ROOT = tmp_path
    call_command("seed_demo", stdout=None)

    restaurant = Restaurant.load()
    assert restaurant.name == "RestoFlow"
    assert "fictif" in restaurant.description_fr
    assert "BIENVENUE" in restaurant.announcement_fr
    assert restaurant.primary_color == "#4B1140"
    assert restaurant.logo and restaurant.favicon and restaurant.hero_image
    # Every dish has its own photo: no placeholder, no burger on a tacos.
    assert not Product.objects.filter(image="").exists()
    photos = [product.image.size for product in Product.objects.all()]
    assert len(set(photos)) == len(photos)


@override_settings(DEMO_MODE=False, DEBUG=False)
def test_seed_demo_refuses_on_a_production_site():
    with pytest.raises(CommandError, match="RESTOFLOW_MODE=demo"):
        call_command("seed_demo", "--no-images")
    assert not Product.objects.exists()


@override_settings(DEMO_MODE=False, DEBUG=False)
def test_demo_orders_refuse_on_a_production_site():
    with pytest.raises(CommandError):
        call_command("seed_demo_orders")


@override_settings(DEBUG=True)
def test_demo_orders_are_fictional_and_labelled():
    call_command("seed_demo", "--no-images", "--no-couriers", stdout=None)
    call_command("seed_demo_orders", "--days", "7", stdout=None)

    orders = Order.objects.all()
    assert orders.count() >= 7 * 3
    assert all(order.customer_name.endswith("(démo)") for order in orders)
    assert all(order.customer_notes == "Commande fictive de démonstration." for order in orders)
    assert all(order.customer_phone.startswith("+2126000") for order in orders)
    # Totals come from the real pricing service.
    for order in orders:
        assert order.total == order.subtotal + order.delivery_fee - order.discount_amount
    # Today has orders waiting for the restaurant, past days are settled.
    statuses = set(orders.values_list("status", flat=True))
    assert OrderStatus.PENDING in statuses
    assert OrderStatus.COMPLETED in statuses

    # Each one has a history that ends on its status, with no date in the future.
    for order in orders:
        events = list(order.events.all())
        assert events[0].status == OrderStatus.PENDING
        assert events[-1].status == order.status
        assert events[-1].created_at <= timezone.now()

    # Running again with --replace swaps them instead of piling up.
    before = orders.count()
    call_command("seed_demo_orders", "--days", "7", "--replace", stdout=None)
    assert Order.objects.count() == before
