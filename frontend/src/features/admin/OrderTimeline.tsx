import { Bike } from 'lucide-react'
import { useTranslation } from 'react-i18next'

import { useLanguage } from '@/hooks/useLanguage'
import { cx } from '@/lib/cx'
import { dayKey, formatDateTime, formatTime } from '@/lib/dates'

import type { AdminOrderDetail, AdminOrderEvent } from './api'
import { STATUS_STYLE } from './status'

/** Everything that happened to an order: what, when, and who did it. */
export function OrderTimeline({ order }: { order: AdminOrderDetail }) {
  const { t } = useTranslation()
  const language = useLanguage()

  const title = (event: AdminOrderEvent) => {
    if (event.kind === 'status')
      return event.status === 'pending'
        ? t('admin.orders.received')
        : t(`admin.status.${event.status}`)
    return event.courier_name
      ? t('admin.orders.assignedTo', { name: event.courier_name })
      : t('admin.orders.unassignedDone')
  }
  const author = (event: AdminOrderEvent) => {
    if (!event.actor_role) return null // before the history existed
    const role = t(`admin.orders.actor.${event.actor_role}`)
    return event.actor_name ? `${role}, ${event.actor_name}` : role
  }

  return (
    <ol>
      {order.events.map((event, index) => {
        const { solid, icon: Icon } =
          event.kind === 'status'
            ? STATUS_STYLE[event.status]
            : { solid: 'bg-surface-raised text-foreground', icon: Bike }
        const previous = order.events[index - 1]
        const sameDay = previous && dayKey(previous.created_at) === dayKey(event.created_at)
        return (
          <li key={event.id} className="relative flex gap-3 pb-5 last:pb-0">
            {index < order.events.length - 1 && (
              <span
                aria-hidden
                className="absolute start-4 top-8 bottom-0 -ms-px w-0.5 bg-border"
              />
            )}
            <span
              className={cx('flex size-8 shrink-0 items-center justify-center rounded-full', solid)}
            >
              <Icon aria-hidden className="size-4" />
            </span>
            <div className="min-w-0 flex-1 pt-1">
              <div className="flex flex-wrap items-baseline justify-between gap-x-3">
                <p className="font-semibold">
                  <bdi>{title(event)}</bdi>
                </p>
                <time
                  dateTime={event.created_at}
                  className="text-sm whitespace-nowrap text-muted tabular-nums"
                >
                  {sameDay
                    ? formatTime(event.created_at, language)
                    : formatDateTime(event.created_at, language)}
                </time>
              </div>
              {author(event) && (
                <p className="text-sm break-words text-muted">
                  <bdi>{author(event)}</bdi>
                </p>
              )}
              {event.status === 'cancelled' && order.cancellation_reason && (
                <p className="mt-1 text-sm font-medium text-danger">
                  {t(`admin.orders.reason.${order.cancellation_reason}`)}
                  {order.cancellation_note && (
                    <bdi className="block break-words">{order.cancellation_note}</bdi>
                  )}
                </p>
              )}
            </div>
          </li>
        )
      })}
    </ol>
  )
}
