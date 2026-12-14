"""
Fictional orders for the demo restaurant, so the dashboard, the order list
and the courier screens have something to show.

Every order is invented: customer names end with "(démo)", phones are
placeholders (06 00 00 0x xx) and the notes say the order is fictional.
They go through the real order service, so amounts, snapshots and WhatsApp
messages are exactly what a real order would produce. Nothing is sent.

Runs only with RESTOFLOW_MODE=demo or DEBUG on.
"""

import random
from datetime import datetime, timedelta

from django.core.management.base import BaseCommand, CommandError
from django.db import transaction
from django.utils import timezone

from apps.delivery.models import Courier, DeliveryZone
from apps.offers.models import Offer
from apps.orders.models import Order, OrderStatus, OrderType
from apps.orders.pricing import ItemRequest, OrderValidationError
from apps.orders.services import CustomerDetails, create_order
from apps.products.models import Product
from apps.restaurant.models import Restaurant

from .seed_demo import demo_allowed

FIRST_NAMES = [
    "Salma", "Yassine", "Imane", "Omar", "Nadia", "Hamza", "Kenza", "Mehdi", "Sara", "Anas",
    "Hiba", "Reda", "Leila", "Ayoub", "Meryem", "Adam", "Zineb", "Ilyas", "Ghita", "Othmane",
]  # fmt: skip
NOTE = "Commande fictive de démonstration."
ADDRESSES = ["Rue fictive 12", "Résidence Démo, appt 4", "Avenue Exemple 33", "Bd Imaginaire 7"]
DEFAULT_DAYS = 30


class Command(BaseCommand):
    help = "Create fictional demo orders over the last days (demo mode or DEBUG only)."

    def add_arguments(self, parser):
        parser.add_argument("--days", type=int, default=DEFAULT_DAYS)
        parser.add_argument(
            "--replace",
            action="store_true",
            help="Delete the previous demo orders (those marked as fictional) first.",
        )

    def handle(self, *args, days: int = DEFAULT_DAYS, replace: bool = False, **options):
        if not demo_allowed():
            raise CommandError("Demo orders only load with RESTOFLOW_MODE=demo (or DEBUG on).")
        products = list(Product.objects.filter(is_active=True, is_available=True))
        zones = list(DeliveryZone.objects.filter(is_active=True))
        if not products or not zones:
            raise CommandError("Load the demo restaurant first: python manage.py seed_demo")

        restaurant = Restaurant.load()
        accepting = restaurant.is_accepting_orders
        if not accepting:  # the order service refuses otherwise
            Restaurant.objects.filter(pk=restaurant.pk).update(is_accepting_orders=True)
        try:
            with transaction.atomic():
                if replace:
                    Order.objects.filter(customer_notes=NOTE).delete()
                count = self._create(products, zones, days)
        finally:
            if not accepting:
                Restaurant.objects.filter(pk=restaurant.pk).update(is_accepting_orders=False)
        self.stdout.write(self.style.SUCCESS(f"{count} fictional demo orders created."))

    def _create(self, products, zones, days: int) -> int:
        rng = random.Random(2026)  # noqa: S311 - same fictional orders on every run
        offer = Offer.objects.filter(is_active=True).prefetch_related("groups__products").first()
        today = timezone.localdate()
        count = 0
        for days_ago in range(days - 1, -1, -1):
            day = today - timedelta(days=days_ago)
            # Busier at weekends, a few orders each day.
            per_day = rng.randint(3, 6) + (3 if day.weekday() in (4, 5) else 0)
            if days_ago == 0:
                per_day = 5  # today: a mix of fresh orders waiting for the restaurant
            for index in range(per_day):
                # Today's orders in progress are deliveries: the courier app has work to show.
                delivery = True if days_ago == 0 and index in (2, 3) else None
                order = self._one_order(rng, products, zones, offer, count, delivery=delivery)
                when = self._time_of(rng, day, today, index)
                status = self._status(rng, order.order_type, days_ago, index)
                self._backdate(order, when, status)
                count += 1
        return count

    @staticmethod
    def _one_order(rng, products, zones, offer, number, *, delivery=None) -> Order:
        items = []
        for product in rng.sample(products, k=rng.randint(3 if delivery else 1, 3)):
            variant = product.variants.filter(is_active=True).order_by("display_order").first()
            items.append(
                ItemRequest(
                    product_id=product.pk,
                    quantity=2 if delivery else rng.choice([1, 1, 1, 2]),
                    variant_id=variant.pk if variant else None,
                )
            )
        if offer and rng.random() < 0.25:
            choices = tuple(
                (group.pk, tuple(rng.choices(list(group.products.all()), k=group.quantity)))
                for group in offer.groups.all()
            )
            items.append(
                ItemRequest(
                    product_id=None,
                    quantity=1,
                    offer_id=offer.pk,
                    choices=tuple(
                        (group_id, tuple(p.pk for p in picked)) for group_id, picked in choices
                    ),
                )
            )
        name = f"{FIRST_NAMES[number % len(FIRST_NAMES)]} (démo)"
        language = rng.choice(["fr", "fr", "ar", "en"])
        if delivery or (delivery is None and rng.random() < 0.6):
            zone = (
                min(zones, key=lambda zone: zone.minimum_order_amount)
                if delivery
                else rng.choice(zones)
            )
            try:
                return create_order(
                    order_type=OrderType.DELIVERY,
                    items=items,
                    customer=CustomerDetails(
                        name=name,
                        phone=f"+2126000{number % 100000:05d}",
                        delivery_address=rng.choice(ADDRESSES),
                        city="Casablanca",
                        notes=NOTE,
                    ),
                    delivery_zone_id=zone.pk,
                    language=language,
                )
            except OrderValidationError as error:
                if error.code != "minimum_order_not_met":
                    raise
                # Too small for delivery: the customer picks it up instead.
        return create_order(
            order_type=OrderType.PICKUP,
            items=items,
            customer=CustomerDetails(
                name=name, phone=f"+2126000{number % 100000:05d}", city="Casablanca", notes=NOTE
            ),
            language=language,
        )

    @staticmethod
    def _time_of(rng, day, today, index) -> datetime:
        hour = rng.choice([12, 13, 13, 14, 19, 20, 20, 21, 21, 22])
        when = timezone.make_aware(datetime.combine(day, datetime.min.time())) + timedelta(
            hours=hour, minutes=rng.randint(0, 59)
        )
        now = timezone.now()
        if day == today and when > now:
            when = now - timedelta(minutes=12 * (index + 1))  # today's orders stay in the past
        return when

    @staticmethod
    def _status(rng, order_type, days_ago, index) -> str:
        if days_ago == 0:
            today = [OrderStatus.PENDING, OrderStatus.PENDING, OrderStatus.CONFIRMED,
                     OrderStatus.PREPARING, OrderStatus.COMPLETED]  # fmt: skip
            status = today[index % len(today)]
            if status == OrderStatus.PREPARING and order_type == OrderType.DELIVERY:
                return OrderStatus.OUT_FOR_DELIVERY
            return status
        return OrderStatus.CANCELLED if rng.random() < 0.07 else OrderStatus.COMPLETED

    @staticmethod
    def _backdate(order: Order, when: datetime, status: str) -> None:
        fields = {"created_at": when, "updated_at": when, "status": status}
        active = status in (OrderStatus.CONFIRMED, OrderStatus.OUT_FOR_DELIVERY)
        if active and order.order_type == OrderType.DELIVERY and order.delivery_zone_id:
            # Local demo couriers (seed_demo without --no-couriers) get today's runs.
            courier = Courier.objects.filter(zones=order.delivery_zone_id).first()
            if courier:
                fields |= {"courier": courier, "assigned_at": when + timedelta(minutes=5)}
                if status == OrderStatus.OUT_FOR_DELIVERY:
                    fields["picked_up_at"] = when + timedelta(minutes=20)
        if status != OrderStatus.PENDING and status != OrderStatus.CANCELLED:
            fields["confirmed_at"] = when + timedelta(minutes=3)
        if status == OrderStatus.COMPLETED and order.order_type == OrderType.DELIVERY:
            fields["delivered_at"] = when + timedelta(minutes=38)
        Order.objects.filter(pk=order.pk).update(**fields)
