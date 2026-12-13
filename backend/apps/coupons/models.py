"""
Promo codes. The discount applies to the items (the subtotal), never to the
delivery fee, and is computed only by the server (`apps.coupons.services`).
"""

from django.core.validators import MinValueValidator, RegexValidator
from django.db import models
from django.utils.translation import gettext_lazy as _

from apps.core.models import TimeStampedModel
from apps.core.money import ZERO, money_field

CODE_PATTERN = r"^[A-Z0-9][A-Z0-9_-]{2,31}$"
validate_code = RegexValidator(
    CODE_PATTERN,
    _("Use 3 to 32 capital letters, digits, dashes or underscores."),
    code="invalid_code",
)


class DiscountType(models.TextChoices):
    PERCENT = "percent", _("Percentage")
    FIXED = "fixed", _("Fixed amount")


class Coupon(TimeStampedModel):
    code = models.CharField(_("code"), max_length=32, unique=True, validators=[validate_code])
    description = models.CharField(_("internal note"), max_length=160, blank=True)
    discount_type = models.CharField(
        _("discount type"), max_length=10, choices=DiscountType.choices
    )
    # A percentage (1-100) or an amount in the restaurant's currency.
    value = money_field(_("value"), validators=[MinValueValidator(ZERO)])
    minimum_order_amount = money_field(
        _("minimum order (items)"), default=ZERO, validators=[MinValueValidator(ZERO)]
    )
    starts_at = models.DateTimeField(_("valid from"), null=True, blank=True)
    expires_at = models.DateTimeField(_("expires at"), null=True, blank=True)
    usage_limit = models.PositiveIntegerField(
        _("usage limit"), null=True, blank=True, help_text=_("Empty: unlimited.")
    )
    # Orders placed with the code. Incremented under a row lock in create_order.
    times_used = models.PositiveIntegerField(_("times used"), default=0, editable=False)
    is_active = models.BooleanField(_("active"), default=True)

    class Meta:
        verbose_name = _("coupon")
        verbose_name_plural = _("coupons")
        ordering = ["-created_at"]
        constraints = [
            models.CheckConstraint(
                condition=models.Q(code__regex=CODE_PATTERN), name="coupon_code_format"
            ),
            models.CheckConstraint(condition=models.Q(value__gt=0), name="coupon_value_positive"),
            models.CheckConstraint(
                condition=~models.Q(discount_type=DiscountType.PERCENT) | models.Q(value__lte=100),
                name="coupon_percent_at_most_100",
            ),
            models.CheckConstraint(
                condition=models.Q(minimum_order_amount__gte=0),
                name="coupon_minimum_non_negative",
            ),
            models.CheckConstraint(
                condition=models.Q(usage_limit__isnull=True)
                | models.Q(times_used__lte=models.F("usage_limit")),
                name="coupon_usage_within_limit",
            ),
            models.CheckConstraint(
                condition=models.Q(starts_at__isnull=True)
                | models.Q(expires_at__isnull=True)
                | models.Q(expires_at__gt=models.F("starts_at")),
                name="coupon_expires_after_start",
            ),
        ]

    def __str__(self) -> str:
        return self.code
