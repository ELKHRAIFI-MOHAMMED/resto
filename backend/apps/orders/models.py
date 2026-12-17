"""
Orders keep **snapshots** of every name and price at the time of ordering.
Foreign keys to the catalog are informational only (SET_NULL): editing or
deleting a product never changes a past order.
"""

from django.conf import settings
from django.db import models
from django.utils import timezone
from django.utils.translation import gettext_lazy as _

from apps.core.models import TimeStampedModel
from apps.core.money import ZERO, money_field
from apps.coupons.models import Coupon
from apps.delivery.models import Courier, DeliveryZone
from apps.offers.models import Offer
from apps.products.models import Addon, Product


class OrderStatus(models.TextChoices):
    # The customer was sent to WhatsApp; the restaurant has not confirmed yet.
    PENDING = "pending", _("Pending confirmation")
    CONFIRMED = "confirmed", _("Confirmed")
    PREPARING = "preparing", _("Preparing")
    READY = "ready", _("Ready for pickup")
    OUT_FOR_DELIVERY = "out_for_delivery", _("Out for delivery")
    # The courier handed it over; the restaurant still has to close the order.
    DELIVERED = "delivered", _("Delivered")
    COMPLETED = "completed", _("Completed")
    CANCELLED = "cancelled", _("Cancelled")


class CancellationReason(models.TextChoices):
    """Why a courier came back with the order."""

    CUSTOMER_ABSENT = "customer_absent", _("Customer absent")
    UNREACHABLE = "unreachable", _("Customer does not answer")
    CUSTOMER_REFUSED = "customer_refused", _("Customer refused the order")
    WRONG_ADDRESS = "wrong_address", _("Wrong address")
    OTHER = "other", _("Other")


class OrderType(models.TextChoices):
    DELIVERY = "delivery", _("Delivery")
    PICKUP = "pickup", _("Pickup")


class Order(TimeStampedModel):
    reference = models.CharField(_("reference"), max_length=20, unique=True, editable=False)
    status = models.CharField(
        _("status"), max_length=20, choices=OrderStatus.choices, default=OrderStatus.PENDING
    )
    order_type = models.CharField(_("order type"), max_length=10, choices=OrderType.choices)

    # Customer
    customer_name = models.CharField(_("customer name"), max_length=120)
    customer_phone = models.CharField(_("customer phone"), max_length=20)
    delivery_address = models.CharField(_("delivery address"), max_length=255, blank=True)
    city = models.CharField(_("city"), max_length=100, blank=True)
    delivery_zone = models.ForeignKey(
        DeliveryZone,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="orders",
        verbose_name=_("delivery zone"),
    )
    delivery_zone_name = models.CharField(_("delivery zone (snapshot)"), max_length=120, blank=True)
    customer_notes = models.TextField(_("customer notes"), blank=True)
    language = models.CharField(
        _("language"), max_length=5, choices=settings.LANGUAGES, default=settings.LANGUAGE_CODE
    )

    # Amounts (authoritative, computed by the backend)
    subtotal = money_field(_("subtotal"))
    delivery_fee = money_field(_("delivery fee"), default=ZERO)
    # Promo code: the discount (on the items only) and the code, as applied.
    discount_amount = money_field(_("discount"), default=ZERO)
    coupon = models.ForeignKey(
        Coupon,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="orders",
        verbose_name=_("coupon"),
    )
    coupon_code = models.CharField(_("coupon code (snapshot)"), max_length=32, blank=True)
    total = money_field(_("total"))
    currency = models.CharField(_("currency"), max_length=3)

    # WhatsApp hand-off snapshot: retrying sends exactly the same message.
    whatsapp_number = models.CharField(_("WhatsApp number"), max_length=15)
    whatsapp_message = models.TextField(_("WhatsApp message"), blank=True)

    confirmed_at = models.DateTimeField(_("confirmed at"), null=True, blank=True)

    # Delivery dispatch
    courier = models.ForeignKey(
        Courier,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="orders",
        verbose_name=_("courier"),
    )
    assigned_at = models.DateTimeField(_("assigned at"), null=True, blank=True)
    picked_up_at = models.DateTimeField(_("picked up at"), null=True, blank=True)
    delivered_at = models.DateTimeField(_("delivered at"), null=True, blank=True)

    # Filled in when a courier cancels during the delivery.
    cancellation_reason = models.CharField(
        _("cancellation reason"), max_length=20, choices=CancellationReason.choices, blank=True
    )
    cancellation_note = models.CharField(_("cancellation note"), max_length=200, blank=True)

    # Random token sent by the client with each checkout attempt. Retrying the
    # same attempt (e.g. after a dropped connection) returns the existing order
    # instead of creating a duplicate.
    client_token = models.UUIDField(
        _("client token"), null=True, blank=True, unique=True, editable=False
    )

    class Meta:
        verbose_name = _("order")
        verbose_name_plural = _("orders")
        ordering = ["-created_at"]
        indexes = [
            models.Index(fields=["status", "created_at"]),
            models.Index(fields=["created_at"]),
            models.Index(fields=["customer_phone"]),
        ]
        constraints = [
            models.CheckConstraint(
                condition=models.Q(subtotal__gte=0)
                & models.Q(delivery_fee__gte=0)
                & models.Q(discount_amount__gte=0),
                name="order_amounts_non_negative",
            ),
            models.CheckConstraint(
                condition=models.Q(discount_amount__lte=models.F("subtotal")),
                name="order_discount_within_subtotal",
            ),
            models.CheckConstraint(
                condition=models.Q(
                    total=models.F("subtotal")
                    + models.F("delivery_fee")
                    - models.F("discount_amount")
                ),
                name="order_total_matches",
            ),
            models.CheckConstraint(
                condition=~models.Q(order_type=OrderType.PICKUP) | models.Q(delivery_fee=0),
                name="order_pickup_has_no_delivery_fee",
            ),
        ]

    def __str__(self) -> str:
        return self.reference

    @property
    def is_confirmed(self) -> bool:
        return self.confirmed_at is not None


class EventKind(models.TextChoices):
    STATUS = "status", _("Status change")
    COURIER = "courier", _("Courier assignment")


class ActorRole(models.TextChoices):
    CUSTOMER = "customer", _("Customer")
    STAFF = "staff", _("Restaurant")
    COURIER = "courier", _("Courier")
    SYSTEM = "system", _("Automatic")


class OrderEvent(models.Model):
    """One step of an order's life. Never edited; names are snapshots."""

    order = models.ForeignKey(Order, on_delete=models.CASCADE, related_name="events")
    kind = models.CharField(_("kind"), max_length=10, choices=EventKind.choices)
    # For a status change: the new status.
    status = models.CharField(_("status"), max_length=20, choices=OrderStatus.choices, blank=True)
    # For a courier assignment: the courier's name, empty when unassigned.
    courier_name = models.CharField(_("courier (snapshot)"), max_length=255, blank=True)
    actor = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="+",
        verbose_name=_("done by"),
    )
    actor_name = models.CharField(_("done by (snapshot)"), max_length=255, blank=True)
    # Empty for orders older than this history, when nobody was recorded.
    actor_role = models.CharField(_("role"), max_length=10, choices=ActorRole.choices, blank=True)
    created_at = models.DateTimeField(_("date"), default=timezone.now)

    class Meta:
        verbose_name = _("order event")
        verbose_name_plural = _("order events")
        ordering = ["created_at", "id"]

    def __str__(self) -> str:
        return f"{self.order_id}: {self.status or self.courier_name or 'unassigned'}"


class OrderItem(models.Model):
    order = models.ForeignKey(Order, on_delete=models.CASCADE, related_name="items")
    product = models.ForeignKey(
        Product,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="order_items",
        verbose_name=_("product"),
    )
    # An offer line has no product: its name and price are the offer's, and the
    # dishes the customer picked are saved as OrderItemChoice rows.
    offer = models.ForeignKey(
        Offer,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="order_items",
        verbose_name=_("offer"),
    )
    product_name = models.CharField(_("product name (snapshot)"), max_length=160)
    product_price = money_field(_("product price (snapshot)"))
    variant_name = models.CharField(_("variant (snapshot)"), max_length=120, blank=True)
    variant_price = money_field(_("variant price (snapshot)"), default=ZERO)
    quantity = models.PositiveSmallIntegerField(_("quantity"))
    # Product price + variant price + add-on prices, for one unit.
    unit_price = money_field(_("unit price (snapshot)"))
    line_total = money_field(_("line total"))
    special_instructions = models.CharField(_("special instructions"), max_length=255, blank=True)

    class Meta:
        verbose_name = _("order item")
        verbose_name_plural = _("order items")
        ordering = ["id"]
        constraints = [
            models.CheckConstraint(
                condition=models.Q(quantity__gte=1), name="order_item_quantity_positive"
            ),
            models.CheckConstraint(
                condition=models.Q(line_total=models.F("unit_price") * models.F("quantity")),
                name="order_item_line_total_matches",
            ),
        ]

    def __str__(self) -> str:
        return f"{self.quantity}x {self.product_name}"


class OrderItemAddon(models.Model):
    order_item = models.ForeignKey(OrderItem, on_delete=models.CASCADE, related_name="addons")
    addon = models.ForeignKey(
        Addon, on_delete=models.SET_NULL, null=True, blank=True, related_name="order_item_addons"
    )
    addon_name = models.CharField(_("add-on name (snapshot)"), max_length=120)
    addon_price = money_field(_("add-on price (snapshot)"))

    class Meta:
        verbose_name = _("order item add-on")
        verbose_name_plural = _("order item add-ons")
        ordering = ["id"]

    def __str__(self) -> str:
        return self.addon_name


class OrderItemChoice(models.Model):
    """A dish picked in one group of an offer, for one unit of the offer line."""

    order_item = models.ForeignKey(OrderItem, on_delete=models.CASCADE, related_name="choices")
    group_name = models.CharField(_("group (snapshot)"), max_length=120)
    product = models.ForeignKey(
        Product,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="order_item_choices",
    )
    # Product name with its size, e.g. "Tacos Poulet (M)".
    product_name = models.CharField(_("product name (snapshot)"), max_length=300)
    quantity = models.PositiveSmallIntegerField(_("quantity"))

    class Meta:
        verbose_name = _("offer choice")
        verbose_name_plural = _("offer choices")
        ordering = ["id"]
        constraints = [
            models.CheckConstraint(
                condition=models.Q(quantity__gte=1), name="order_item_choice_quantity_positive"
            ),
        ]

    def __str__(self) -> str:
        return f"{self.quantity}x {self.product_name}"


class OrderSequence(models.Model):
    """Per-year counter behind references such as RF-2026-0001."""

    year = models.PositiveIntegerField(primary_key=True)
    last_value = models.PositiveIntegerField(default=0)

    class Meta:
        verbose_name = _("order sequence")
        verbose_name_plural = _("order sequences")

    def __str__(self) -> str:
        return f"{self.year}: {self.last_value}"
