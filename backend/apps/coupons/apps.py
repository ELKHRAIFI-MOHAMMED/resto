"""Promo codes: a fixed or percentage discount on the items, checked by the server."""

from django.apps import AppConfig


class CouponsConfig(AppConfig):
    default_auto_field = "django.db.models.BigAutoField"
    name = "apps.coupons"
    verbose_name = "Coupons"
