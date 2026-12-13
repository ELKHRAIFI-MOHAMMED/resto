"""
Brand colours. Only strict `#RRGGBB` values are accepted, so a colour can be
dropped into a CSS custom property without any risk of CSS injection.
"""

import re

from django.core.validators import RegexValidator
from django.db import models
from django.utils.translation import gettext_lazy as _

HEX_COLOR_PATTERN = r"^#[0-9A-Fa-f]{6}$"
_HEX_COLOR = re.compile(HEX_COLOR_PATTERN)

validate_hex_color = RegexValidator(
    HEX_COLOR_PATTERN,
    _("Enter a colour in the #RRGGBB format, e.g. #2340D8."),
    code="invalid_color",
)


def is_hex_color(value: str) -> bool:
    return bool(_HEX_COLOR.match(value or ""))


def relative_luminance(value: str) -> float:
    """WCAG relative luminance of a #RRGGBB colour."""

    def channel(hex_pair: str) -> float:
        c = int(hex_pair, 16) / 255
        return c / 12.92 if c <= 0.03928 else ((c + 0.055) / 1.055) ** 2.4

    r, g, b = (channel(value[i : i + 2]) for i in (1, 3, 5))
    return 0.2126 * r + 0.7152 * g + 0.0722 * b


def contrast_ratio(first: str, second: str) -> float:
    lighter, darker = sorted((relative_luminance(first), relative_luminance(second)), reverse=True)
    return (lighter + 0.05) / (darker + 0.05)


def color_field(verbose_name, default: str) -> models.CharField:
    return models.CharField(
        verbose_name, max_length=7, default=default, validators=[validate_hex_color]
    )


def color_constraint(field: str, name: str) -> models.CheckConstraint:
    return models.CheckConstraint(
        condition=models.Q(**{f"{field}__regex": HEX_COLOR_PATTERN}), name=name
    )
