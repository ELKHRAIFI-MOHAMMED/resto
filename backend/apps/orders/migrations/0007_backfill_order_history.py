"""History of the orders placed before it existed, from the dates they carry."""

from django.db import migrations


def backfill(apps, schema_editor):
    Order = apps.get_model("orders", "Order")
    OrderEvent = apps.get_model("orders", "OrderEvent")

    def rows(order):
        user = order.courier.user if order.courier else None
        rider = (f"{user.first_name} {user.last_name}".strip() or user.email) if user else ""
        by_courier = {"actor_role": "courier" if rider else "", "actor_name": rider}
        customer = {"actor_role": "customer", "actor_name": order.customer_name}
        steps = [
            (order.created_at, {"status": "pending", **customer}),
            (order.confirmed_at, {"status": "confirmed", "actor_role": "staff"}),
            (
                order.assigned_at if rider else None,
                {"kind": "courier", "courier_name": rider},
            ),
            (order.picked_up_at, {"status": "out_for_delivery", **by_courier}),
            (order.delivered_at, {"status": "delivered", **by_courier}),
        ]
        steps = [(at, fields) for at, fields in steps if at]
        if order.status not in [fields.get("status") for _at, fields in steps]:
            # No exact date for this one: the last time the order changed.
            steps.append((order.updated_at, {"status": order.status}))
        # sorted() is stable: steps with the same date keep the order above.
        for at, fields in sorted(steps, key=lambda step: step[0]):
            yield OrderEvent(order=order, created_at=at, **{"kind": "status", **fields})

    orders = Order.objects.filter(events__isnull=True).select_related("courier__user")
    batch = []
    for order in orders.order_by("pk").iterator(chunk_size=500):
        batch.extend(rows(order))
        if len(batch) >= 2000:
            OrderEvent.objects.bulk_create(batch)
            batch = []
    OrderEvent.objects.bulk_create(batch)


def check_foreign_keys_now(apps, schema_editor):
    """
    On Vercel every migration runs in one transaction (apps/core/bootstrap.py),
    and PostgreSQL refuses to alter a table whose new rows still wait for their
    foreign key check, as the Supabase lockdown does right after.
    """
    with schema_editor.connection.cursor() as cursor:
        cursor.execute("SET CONSTRAINTS ALL IMMEDIATE")
        cursor.execute("SET CONSTRAINTS ALL DEFERRED")


class Migration(migrations.Migration):
    dependencies = [
        ("orders", "0006_order_history_and_delivered"),
        ("accounts", "0001_initial"),
    ]

    operations = [
        migrations.RunPython(backfill, migrations.RunPython.noop),
        migrations.RunPython(check_foreign_keys_now, migrations.RunPython.noop),
    ]
