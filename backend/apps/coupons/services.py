"""Coupon checks and discount computation. The only place a discount is decided."""

from dataclasses import dataclass
from decimal import Decimal

from django.db.models import F
from django.utils import timezone
from django.utils.translation import gettext as _

from apps.core.exceptions import BusinessRuleError
from apps.core.money import ZERO, quantize

from .models import Coupon, DiscountType


class CouponError(BusinessRuleError):
    """A code that cannot be applied to this order (400)."""


@dataclass(frozen=True)
class AppliedCoupon:
    coupon: Coupon
    code: str
    discount: Decimal


def normalize_code(code: str | None) -> str:
    return (code or "").strip().upper()


def compute_discount(coupon: Coupon, subtotal: Decimal) -> Decimal:
    """Never more than the items: an order total cannot go below the delivery fee."""
    if coupon.discount_type == DiscountType.PERCENT:
        amount = subtotal * coupon.value / Decimal(100)
    else:
        amount = coupon.value
    return quantize(min(max(amount, ZERO), subtotal))


def check_coupon(coupon: Coupon | None, subtotal: Decimal, currency: str) -> None:
    """Raise a CouponError with a stable code when the coupon cannot be used now."""
    now = timezone.now()
    if coupon is None or not coupon.is_active:
        raise CouponError("coupon_invalid", _("This promo code is not valid."))
    if coupon.starts_at and coupon.starts_at > now:
        raise CouponError("coupon_not_started", _("This promo code is not valid yet."))
    if coupon.expires_at and coupon.expires_at <= now:
        raise CouponError("coupon_expired", _("This promo code has expired."))
    if coupon.usage_limit is not None and coupon.times_used >= coupon.usage_limit:
        raise CouponError("coupon_exhausted", _("This promo code has already been fully used."))
    if subtotal < coupon.minimum_order_amount:
        raise CouponError(
            "coupon_minimum_not_met",
            _("This promo code needs an order of at least %(amount)s %(currency)s.")
            % {"amount": coupon.minimum_order_amount, "currency": currency},
            {"minimum_order_amount": str(coupon.minimum_order_amount)},
        )


def apply_coupon(
    code: str | None, subtotal: Decimal, currency: str, *, lock: bool = False
) -> AppliedCoupon | None:
    """
    The coupon for `code` and its discount, or None without a code. With
    `lock`, the coupon row stays locked until the transaction ends, so the
    usage limit holds under concurrent orders.
    """
    code = normalize_code(code)
    if not code:
        return None
    queryset = Coupon.objects.select_for_update() if lock else Coupon.objects.all()
    coupon = queryset.filter(code=code).first()
    check_coupon(coupon, subtotal, currency)
    discount = compute_discount(coupon, subtotal)
    return AppliedCoupon(coupon=coupon, code=coupon.code, discount=discount)


def record_use(coupon: Coupon) -> None:
    """Count one order. Call inside the transaction that locked the coupon."""
    Coupon.objects.filter(pk=coupon.pk).update(times_used=F("times_used") + 1)
