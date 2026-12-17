"""
Order history: one row per status change or courier assignment, with who did
it. Written by the services, in the same transaction as the change itself.
"""

from .models import ActorRole, EventKind, Order, OrderEvent, OrderStatus


def _actor_fields(actor) -> dict:
    if actor is None:
        return {"actor_role": ActorRole.SYSTEM}
    return {
        "actor": actor,
        "actor_name": actor.get_full_name() or actor.email.split("@")[0],
        "actor_role": ActorRole.COURIER if actor.is_courier else ActorRole.STAFF,
    }


def record_created(order: Order) -> OrderEvent:
    return OrderEvent.objects.create(
        order=order,
        kind=EventKind.STATUS,
        status=OrderStatus.PENDING,
        actor_name=order.customer_name,
        actor_role=ActorRole.CUSTOMER,
        created_at=order.created_at,
    )


def record_status(order: Order, actor=None) -> OrderEvent:
    return OrderEvent.objects.create(
        order=order, kind=EventKind.STATUS, status=order.status, **_actor_fields(actor)
    )


def record_courier(order: Order, actor=None) -> OrderEvent:
    """The order was given to a courier, or taken back (empty courier name)."""
    return OrderEvent.objects.create(
        order=order,
        kind=EventKind.COURIER,
        courier_name=order.courier.display_name if order.courier else "",
        **_actor_fields(actor),
    )
