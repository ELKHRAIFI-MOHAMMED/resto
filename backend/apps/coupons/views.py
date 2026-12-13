from drf_spectacular.utils import extend_schema
from rest_framework import viewsets

from apps.core.views import StaffAPIMixin

from .models import Coupon
from .serializers import AdminCouponSerializer


@extend_schema(tags=["admin: coupons"])
class AdminCouponViewSet(StaffAPIMixin, viewsets.ModelViewSet):
    """Promo codes. Past orders keep the code and discount they were placed with."""

    serializer_class = AdminCouponSerializer
    queryset = Coupon.objects.all()
    pagination_class = None
    filterset_fields = ["is_active", "discount_type"]
    search_fields = ["code", "description"]
    ordering_fields = ["code", "created_at", "expires_at", "times_used"]
    ordering = ["-created_at"]
