from django.conf import settings
from django.utils.translation import gettext_lazy as _
from drf_spectacular.utils import extend_schema_field
from rest_framework import serializers

from apps.core.money import MONEY_FIELD_KWARGS
from apps.core.phone import normalize_customer_phone
from apps.delivery.models import Courier

from .dispatch import DELIVERY_OVER_STATUSES
from .models import (
    CancellationReason,
    Order,
    OrderEvent,
    OrderItem,
    OrderItemAddon,
    OrderItemChoice,
    OrderStatus,
    OrderType,
)
from .pricing import ItemRequest
from .services import CustomerDetails, allowed_next_statuses


def _money(**kwargs) -> serializers.DecimalField:
    return serializers.DecimalField(**MONEY_FIELD_KWARGS, read_only=True, **kwargs)


# ---------------------------------------------------------------------------
# Checkout input: identifiers and quantities only, never prices
# ---------------------------------------------------------------------------


class OfferChoiceInputSerializer(serializers.Serializer):
    group = serializers.IntegerField(min_value=1)
    products = serializers.ListField(
        child=serializers.IntegerField(min_value=1), allow_empty=False, max_length=20
    )


class OrderItemInputSerializer(serializers.Serializer):
    """Either a product (with its options) or an offer (with the dishes picked)."""

    product = serializers.IntegerField(min_value=1, required=False, allow_null=True)
    offer = serializers.IntegerField(min_value=1, required=False, allow_null=True)
    choices = OfferChoiceInputSerializer(many=True, required=False, default=list, max_length=10)
    variant = serializers.IntegerField(min_value=1, required=False, allow_null=True)
    addons = serializers.ListField(
        child=serializers.IntegerField(min_value=1), required=False, default=list, max_length=20
    )
    quantity = serializers.IntegerField(min_value=1, max_value=settings.ORDER_MAX_ITEM_QUANTITY)
    special_instructions = serializers.CharField(
        max_length=255, required=False, allow_blank=True, default=""
    )

    def validate_addons(self, value: list[int]) -> list[int]:
        if len(value) != len(set(value)):
            raise serializers.ValidationError(_("An extra can only be selected once."))
        return value

    def validate(self, attrs):
        is_offer = attrs.get("offer") is not None
        if is_offer == (attrs.get("product") is not None):
            raise serializers.ValidationError(
                _("Each item needs either a product or an offer."), code="item_kind"
            )
        if is_offer and (attrs.get("variant") or attrs.get("addons")):
            raise serializers.ValidationError(
                _("Options cannot be added to an offer."), code="offer_options"
            )
        if not is_offer and attrs.get("choices"):
            raise serializers.ValidationError(
                _("Choices only apply to offers."), code="offer_choices"
            )
        return attrs

    def to_item_request(self, data) -> ItemRequest:
        return ItemRequest(
            product_id=data.get("product"),
            quantity=data["quantity"],
            variant_id=data.get("variant"),
            addon_ids=tuple(data.get("addons", ())),
            special_instructions=data.get("special_instructions", ""),
            offer_id=data.get("offer"),
            choices=tuple(
                (choice["group"], tuple(choice["products"])) for choice in data.get("choices", ())
            ),
        )


class OrderQuoteInputSerializer(serializers.Serializer):
    order_type = serializers.ChoiceField(choices=OrderType.choices, required=False, allow_null=True)
    delivery_zone = serializers.IntegerField(min_value=1, required=False, allow_null=True)
    items = OrderItemInputSerializer(
        many=True, allow_empty=False, max_length=settings.ORDER_MAX_LINES
    )
    coupon_code = serializers.CharField(max_length=32, required=False, allow_blank=True, default="")

    def item_requests(self) -> list[ItemRequest]:
        item_serializer = OrderItemInputSerializer()
        return [item_serializer.to_item_request(item) for item in self.validated_data["items"]]


class OrderCreateInputSerializer(OrderQuoteInputSerializer):
    order_type = serializers.ChoiceField(choices=OrderType.choices)
    client_token = serializers.UUIDField(required=False, allow_null=True)
    customer_name = serializers.CharField(min_length=2, max_length=120)
    customer_phone = serializers.CharField(max_length=30)
    delivery_address = serializers.CharField(
        max_length=255, required=False, allow_blank=True, default=""
    )
    city = serializers.CharField(max_length=100, required=False, allow_blank=True, default="")
    customer_notes = serializers.CharField(
        max_length=500, required=False, allow_blank=True, default=""
    )

    def validate_customer_phone(self, value: str) -> str:
        return normalize_customer_phone(value)

    def validate(self, attrs):
        if attrs["order_type"] == OrderType.DELIVERY:
            errors = {}
            if not attrs.get("delivery_address", "").strip():
                errors["delivery_address"] = [_("The delivery address is required.")]
            if not attrs.get("city", "").strip():
                errors["city"] = [_("The city is required.")]
            if not attrs.get("delivery_zone"):
                errors["delivery_zone"] = [_("Please choose your delivery zone.")]
            if errors:
                raise serializers.ValidationError(errors)
        else:
            attrs["delivery_zone"] = None
            attrs["delivery_address"] = ""
        return attrs

    def customer_details(self) -> CustomerDetails:
        data = self.validated_data
        return CustomerDetails(
            name=data["customer_name"],
            phone=data["customer_phone"],
            delivery_address=data["delivery_address"],
            city=data["city"],
            notes=data["customer_notes"],
        )


# ---------------------------------------------------------------------------
# Quote output (built from the pricing dataclasses)
# ---------------------------------------------------------------------------


class PricedAddonSerializer(serializers.Serializer):
    id = serializers.IntegerField(source="addon.pk", read_only=True)
    name = serializers.CharField(read_only=True)
    price = _money()


class PricedChoiceSerializer(serializers.Serializer):
    group = serializers.IntegerField(source="group.pk", read_only=True)
    group_name = serializers.CharField(read_only=True)
    product = serializers.IntegerField(source="product.pk", read_only=True)
    product_name = serializers.CharField(read_only=True)
    quantity = serializers.IntegerField(read_only=True)


class PricedItemSerializer(serializers.Serializer):
    product = serializers.IntegerField(
        source="product.pk", read_only=True, allow_null=True, default=None
    )
    offer = serializers.IntegerField(
        source="offer.pk", read_only=True, allow_null=True, default=None
    )
    choices = PricedChoiceSerializer(many=True, read_only=True)
    product_name = serializers.CharField(read_only=True)
    product_price = _money()
    variant = serializers.IntegerField(
        source="variant.pk", read_only=True, allow_null=True, default=None
    )
    variant_name = serializers.CharField(read_only=True)
    variant_price = _money()
    addons = PricedAddonSerializer(many=True, read_only=True)
    quantity = serializers.IntegerField(read_only=True)
    unit_price = _money()
    line_total = _money()


class OrderQuoteSerializer(serializers.Serializer):
    order_type = serializers.CharField(read_only=True, allow_null=True)
    items = PricedItemSerializer(many=True, read_only=True)
    subtotal = _money()
    delivery_fee = _money()
    total = _money()
    currency = serializers.CharField(read_only=True)
    delivery_zone = serializers.IntegerField(
        source="delivery_zone.pk", read_only=True, allow_null=True, default=None
    )
    delivery_zone_name = serializers.CharField(read_only=True)
    minimum_order_amount = _money()
    free_delivery_applied = serializers.BooleanField(read_only=True)
    discount_amount = _money()
    coupon_code = serializers.CharField(read_only=True)


# ---------------------------------------------------------------------------
# Saved orders
# ---------------------------------------------------------------------------


class OrderItemAddonSerializer(serializers.ModelSerializer):
    class Meta:
        model = OrderItemAddon
        fields = ["id", "addon", "addon_name", "addon_price"]
        read_only_fields = fields


class OrderItemChoiceSerializer(serializers.ModelSerializer):
    class Meta:
        model = OrderItemChoice
        fields = ["id", "group_name", "product", "product_name", "quantity"]
        read_only_fields = fields


class OrderItemSerializer(serializers.ModelSerializer):
    addons = OrderItemAddonSerializer(many=True, read_only=True)
    choices = OrderItemChoiceSerializer(many=True, read_only=True)

    class Meta:
        model = OrderItem
        fields = [
            "id",
            "product",
            "offer",
            "product_name",
            "product_price",
            "variant_name",
            "variant_price",
            "addons",
            "choices",
            "quantity",
            "unit_price",
            "line_total",
            "special_instructions",
        ]
        read_only_fields = fields


class StaffOrderItemSerializer(OrderItemSerializer):
    """An order line with the current photo of its dish (null once the dish is deleted)."""

    image = serializers.SerializerMethodField()

    class Meta(OrderItemSerializer.Meta):
        fields = [*OrderItemSerializer.Meta.fields, "image"]
        read_only_fields = fields

    def get_image(self, item: OrderItem) -> str | None:
        source = item.product or item.offer
        if source is None or not source.image:
            return None
        request = self.context.get("request")
        return request.build_absolute_uri(source.image.url) if request else source.image.url


class WhatsAppHandoffSerializer(serializers.Serializer):
    phone = serializers.CharField(source="whatsapp_number", read_only=True)
    message = serializers.CharField(source="whatsapp_message", read_only=True)
    # Demo sites show the message instead of opening WhatsApp: no real line is ever reached.
    simulated = serializers.SerializerMethodField()

    def get_simulated(self, order) -> bool:
        return settings.DEMO_MODE


class OrderCreatedSerializer(serializers.ModelSerializer):
    """
    Returned after checkout. The frontend builds
    https://wa.me/<whatsapp.phone>?text=<encodeURIComponent(whatsapp.message)>.
    """

    items = OrderItemSerializer(many=True, read_only=True)
    whatsapp = WhatsAppHandoffSerializer(source="*", read_only=True)

    class Meta:
        model = Order
        fields = [
            "reference",
            "status",
            "order_type",
            "customer_name",
            "customer_phone",
            "delivery_address",
            "city",
            "delivery_zone_name",
            "customer_notes",
            "items",
            "subtotal",
            "delivery_fee",
            "discount_amount",
            "coupon_code",
            "total",
            "currency",
            "language",
            "created_at",
            "whatsapp",
        ]
        read_only_fields = fields


class AdminOrderListSerializer(serializers.ModelSerializer):
    """Enough to check an order and move it forward without opening it."""

    items = StaffOrderItemSerializer(many=True, read_only=True)
    allowed_statuses = serializers.SerializerMethodField()
    item_count = serializers.IntegerField(read_only=True)
    courier_name = serializers.CharField(
        source="courier.display_name", read_only=True, default=None
    )

    class Meta:
        model = Order
        fields = [
            "id",
            "reference",
            "status",
            "allowed_statuses",
            "order_type",
            "customer_name",
            "customer_phone",
            "delivery_address",
            "city",
            "delivery_zone",
            "delivery_zone_name",
            "customer_notes",
            "item_count",
            "items",
            "delivery_fee",
            "discount_amount",
            "total",
            "currency",
            "created_at",
            "confirmed_at",
            "courier",
            "courier_name",
            "picked_up_at",
            "delivered_at",
            "cancellation_reason",
            "cancellation_note",
        ]
        read_only_fields = fields

    def get_allowed_statuses(self, order: Order) -> list[str]:
        return allowed_next_statuses(order)


class OrderCountsSerializer(serializers.Serializer):
    """How many orders are in each status, whatever the filters."""

    def get_fields(self):
        return {status: serializers.IntegerField(read_only=True) for status in OrderStatus.values}


class OrderEventSerializer(serializers.ModelSerializer):
    class Meta:
        model = OrderEvent
        fields = ["id", "kind", "status", "courier_name", "actor_name", "actor_role", "created_at"]
        read_only_fields = fields


class AdminOrderDetailSerializer(serializers.ModelSerializer):
    items = StaffOrderItemSerializer(many=True, read_only=True)
    events = OrderEventSerializer(many=True, read_only=True)
    allowed_statuses = serializers.SerializerMethodField()
    courier_name = serializers.CharField(
        source="courier.display_name", read_only=True, default=None
    )
    courier_phone = serializers.CharField(source="courier.phone", read_only=True, default=None)

    class Meta:
        model = Order
        fields = [
            "id",
            "reference",
            "status",
            "allowed_statuses",
            "order_type",
            "customer_name",
            "customer_phone",
            "delivery_address",
            "city",
            "delivery_zone",
            "delivery_zone_name",
            "customer_notes",
            "language",
            "items",
            "subtotal",
            "delivery_fee",
            "discount_amount",
            "coupon_code",
            "total",
            "currency",
            "whatsapp_number",
            "whatsapp_message",
            "created_at",
            "updated_at",
            "confirmed_at",
            "courier",
            "courier_name",
            "courier_phone",
            "assigned_at",
            "picked_up_at",
            "delivered_at",
            "cancellation_reason",
            "cancellation_note",
            "events",
        ]
        read_only_fields = fields

    def get_allowed_statuses(self, order: Order) -> list[str]:
        return allowed_next_statuses(order)


class CourierAssignmentSerializer(serializers.Serializer):
    courier = serializers.PrimaryKeyRelatedField(queryset=Courier.objects.all(), allow_null=True)


class CourierOrderSerializer(serializers.ModelSerializer):
    """What a courier needs to deliver: address, contact, contents, amount to collect."""

    items = OrderItemSerializer(many=True, read_only=True)
    ended_at = serializers.SerializerMethodField(help_text="When it was delivered or cancelled.")

    class Meta:
        model = Order
        fields = [
            "id",
            "reference",
            "status",
            "customer_name",
            "customer_phone",
            "delivery_address",
            "city",
            "delivery_zone_name",
            "customer_notes",
            "items",
            "total",
            "currency",
            "created_at",
            "assigned_at",
            "picked_up_at",
            "delivered_at",
            "cancellation_reason",
            "cancellation_note",
            "ended_at",
        ]
        read_only_fields = fields

    @extend_schema_field(serializers.DateTimeField(allow_null=True))
    def get_ended_at(self, order: Order):
        if order.status not in DELIVERY_OVER_STATUSES:
            return None
        return serializers.DateTimeField().to_representation(order.delivered_at or order.updated_at)


class CourierCancelSerializer(serializers.Serializer):
    reason = serializers.ChoiceField(choices=CancellationReason.choices)
    note = serializers.CharField(max_length=200, required=False, allow_blank=True, default="")

    def validate(self, attrs):
        if attrs["reason"] == CancellationReason.OTHER and not attrs["note"]:
            raise serializers.ValidationError({"note": _("Say what happened.")})
        return attrs


class CourierProfileSerializer(serializers.ModelSerializer):
    email = serializers.EmailField(source="user.email", read_only=True)
    name = serializers.CharField(source="display_name", read_only=True)
    zones = serializers.SerializerMethodField()

    class Meta:
        model = Courier
        fields = ["id", "email", "name", "phone", "is_on_duty", "zones"]
        read_only_fields = ["id", "email", "name", "phone", "zones"]

    def get_zones(self, courier) -> list[str]:
        return [zone.name_fr for zone in courier.zones.all()]


class OrderStatusUpdateSerializer(serializers.Serializer):
    status = serializers.ChoiceField(choices=OrderStatus.choices)


# ---------------------------------------------------------------------------
# Dashboard
# ---------------------------------------------------------------------------


class _StatusCountsSerializer(serializers.Serializer):
    def get_fields(self):
        return {status: serializers.IntegerField() for status in OrderStatus.values}


class _OrderTotalsSerializer(serializers.Serializer):
    initiated = serializers.IntegerField()
    confirmed = serializers.IntegerField()
    revenue = serializers.DecimalField(**MONEY_FIELD_KWARGS)
    by_status = _StatusCountsSerializer()


class _ProductTotalsSerializer(serializers.Serializer):
    total = serializers.IntegerField()
    active = serializers.IntegerField()
    available = serializers.IntegerField()


class _PopularProductSerializer(serializers.Serializer):
    product_id = serializers.IntegerField()
    name = serializers.CharField()
    quantity = serializers.IntegerField()
    revenue = serializers.DecimalField(**MONEY_FIELD_KWARGS)
    orders = serializers.IntegerField()


class _DailyStatsSerializer(serializers.Serializer):
    date = serializers.DateField()
    orders = serializers.IntegerField()
    confirmed = serializers.IntegerField()
    revenue = serializers.DecimalField(**MONEY_FIELD_KWARGS)


class _SummarySerializer(serializers.Serializer):
    orders = serializers.IntegerField()
    confirmed = serializers.IntegerField()
    pending = serializers.IntegerField()
    completed = serializers.IntegerField()
    cancelled = serializers.IntegerField()
    revenue = serializers.DecimalField(**MONEY_FIELD_KWARGS)
    average_order_value = serializers.DecimalField(**MONEY_FIELD_KWARGS)


class _PeriodSummarySerializer(_SummarySerializer):
    start = serializers.DateField()
    end = serializers.DateField()


class _OrderTypeStatsSerializer(serializers.Serializer):
    orders = serializers.IntegerField()
    revenue = serializers.DecimalField(**MONEY_FIELD_KWARGS)


class _OrderTypesSerializer(serializers.Serializer):
    delivery = _OrderTypeStatsSerializer()
    pickup = _OrderTypeStatsSerializer()


class DashboardSerializer(serializers.Serializer):
    orders = _OrderTotalsSerializer()
    today = _SummarySerializer()
    period = _PeriodSummarySerializer()
    order_types = _OrderTypesSerializer()
    products = _ProductTotalsSerializer()
    popular_products = _PopularProductSerializer(many=True)
    orders_by_date = _DailyStatsSerializer(many=True)
    period_days = serializers.IntegerField()
