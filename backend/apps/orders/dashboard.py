"""Aggregated statistics for the administration dashboard."""

from datetime import date, timedelta
from decimal import ROUND_HALF_UP, Decimal

from django.db.models import Count, Max, Q, QuerySet, Sum
from django.db.models.functions import TruncDate
from django.utils import timezone

from apps.core.money import ZERO
from apps.products.models import Product

from .models import Order, OrderItem, OrderStatus, OrderType

POPULAR_PRODUCTS_LIMIT = 5
MAX_PERIOD_DAYS = 366
# Revenue only counts orders the restaurant actually confirmed and did not cancel.
_COUNTED_REVENUE = Q(confirmed_at__isnull=False) & ~Q(status=OrderStatus.CANCELLED)
_CENT = Decimal("0.01")


def _average(revenue: Decimal, count: int) -> Decimal:
    """Average order value of the counted (confirmed, not cancelled) orders."""
    if not count:
        return ZERO
    return (revenue / count).quantize(_CENT, rounding=ROUND_HALF_UP)


def _summary(orders: QuerySet[Order]) -> dict:
    """Counts and money for a set of orders (a day, a period)."""
    row = orders.aggregate(
        orders=Count("id"),
        confirmed=Count("id", filter=Q(confirmed_at__isnull=False)),
        counted=Count("id", filter=_COUNTED_REVENUE),
        revenue=Sum("total", filter=_COUNTED_REVENUE),
        pending=Count("id", filter=Q(status=OrderStatus.PENDING)),
        completed=Count("id", filter=Q(status=OrderStatus.COMPLETED)),
        cancelled=Count("id", filter=Q(status=OrderStatus.CANCELLED)),
    )
    revenue = row.pop("revenue") or ZERO
    counted = row.pop("counted")
    return {**row, "revenue": revenue, "average_order_value": _average(revenue, counted)}


def _order_types(orders: QuerySet[Order]) -> dict:
    """Delivery vs pickup: every order, and the revenue of the counted ones."""
    rows = {
        row["order_type"]: row
        for row in orders.order_by()
        .values("order_type")
        .annotate(orders=Count("id"), revenue=Sum("total", filter=_COUNTED_REVENUE))
    }
    return {
        order_type: {
            "orders": rows.get(order_type, {}).get("orders", 0),
            "revenue": rows.get(order_type, {}).get("revenue") or ZERO,
        }
        for order_type in OrderType.values
    }


def resolve_period(
    *, days: int | None = None, start: date | None = None, end: date | None = None
) -> tuple[date, date]:
    """The first and last day (inclusive) of the period, in the restaurant's time zone."""
    if start and end:
        return start, end
    today = timezone.localdate()
    return today - timedelta(days=(days or 30) - 1), today


def dashboard_stats(
    *, days: int | None = 30, start: date | None = None, end: date | None = None
) -> dict:
    start, end = resolve_period(days=days, start=start, end=end)
    period_days = (end - start).days + 1
    orders = Order.objects.all()
    in_period = orders.filter(created_at__date__gte=start, created_at__date__lte=end)
    today = timezone.localdate()

    status_counts = dict(
        orders.order_by()
        .values_list("status")
        .annotate(count=Count("id"))
        .values_list("status", "count")
    )
    totals = orders.aggregate(
        initiated=Count("id"),
        confirmed=Count("id", filter=Q(confirmed_at__isnull=False)),
        revenue=Sum("total", filter=_COUNTED_REVENUE),
    )

    products = Product.objects.aggregate(
        total=Count("id"),
        active=Count("id", filter=Q(is_active=True)),
        available=Count("id", filter=Q(is_active=True, is_available=True)),
    )

    # Best sellers of the period, cancelled orders excluded.
    popular = (
        OrderItem.objects.filter(
            product__isnull=False,
            order__created_at__date__gte=start,
            order__created_at__date__lte=end,
        )
        .exclude(order__status=OrderStatus.CANCELLED)
        .values("product_id")
        .annotate(
            name=Max("product__name_fr"),
            quantity=Sum("quantity"),
            revenue=Sum("line_total"),
            orders=Count("order", distinct=True),
        )
        .order_by("-quantity", "product_id")[:POPULAR_PRODUCTS_LIMIT]
    )

    daily_rows = {
        row["day"]: row
        for row in in_period.annotate(day=TruncDate("created_at"))
        .order_by()
        .values("day")
        .annotate(
            orders=Count("id"),
            confirmed=Count("id", filter=Q(confirmed_at__isnull=False)),
            revenue=Sum("total", filter=_COUNTED_REVENUE),
        )
    }
    by_date = []
    for offset in range(period_days):
        day = start + timedelta(days=offset)
        row = daily_rows.get(day, {})
        by_date.append(
            {
                "date": day,
                "orders": row.get("orders", 0),
                "confirmed": row.get("confirmed", 0),
                "revenue": row.get("revenue") or ZERO,
            }
        )

    return {
        "orders": {
            "initiated": totals["initiated"],
            "confirmed": totals["confirmed"],
            "revenue": totals["revenue"] or ZERO,
            "by_status": {status: status_counts.get(status, 0) for status in OrderStatus.values},
        },
        "today": _summary(orders.filter(created_at__date=today)),
        "period": {"start": start, "end": end, **_summary(in_period)},
        "order_types": _order_types(in_period),
        "products": products,
        "popular_products": [
            {
                "product_id": row["product_id"],
                "name": row["name"],
                "quantity": row["quantity"],
                "revenue": row["revenue"],
                "orders": row["orders"],
            }
            for row in popular
        ],
        "orders_by_date": by_date,
        "period_days": period_days,
    }
