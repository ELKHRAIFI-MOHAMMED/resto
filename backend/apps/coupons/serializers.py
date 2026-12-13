from django.utils.translation import gettext as _
from rest_framework import serializers

from .models import Coupon, DiscountType
from .services import normalize_code


class AdminCouponSerializer(serializers.ModelSerializer):
    class Meta:
        model = Coupon
        fields = [
            "id",
            "code",
            "description",
            "discount_type",
            "value",
            "minimum_order_amount",
            "starts_at",
            "expires_at",
            "usage_limit",
            "times_used",
            "is_active",
            "created_at",
            "updated_at",
        ]
        read_only_fields = ["times_used", "created_at", "updated_at"]

    def to_internal_value(self, data):
        # Codes are stored in capitals; customers may type them in any case.
        if hasattr(data, "copy") and "code" in data:
            data = data.copy()
            data["code"] = normalize_code(data["code"])
        return super().to_internal_value(data)

    def validate(self, attrs):
        current = self.instance
        discount_type = attrs.get("discount_type", getattr(current, "discount_type", None))
        value = attrs.get("value", getattr(current, "value", None))
        starts_at = attrs.get("starts_at", getattr(current, "starts_at", None))
        expires_at = attrs.get("expires_at", getattr(current, "expires_at", None))
        usage_limit = attrs.get("usage_limit", getattr(current, "usage_limit", None))
        errors = {}
        if value is not None and value <= 0:
            errors["value"] = [_("The discount must be greater than zero.")]
        elif discount_type == DiscountType.PERCENT and value is not None and value > 100:
            errors["value"] = [_("A percentage cannot exceed 100.")]
        if starts_at and expires_at and expires_at <= starts_at:
            errors["expires_at"] = [_("The end must be after the start.")]
        if current and usage_limit is not None and usage_limit < current.times_used:
            errors["usage_limit"] = [
                _("The code was already used %(count)s times.") % {"count": current.times_used}
            ]
        if errors:
            raise serializers.ValidationError(errors)
        return attrs
