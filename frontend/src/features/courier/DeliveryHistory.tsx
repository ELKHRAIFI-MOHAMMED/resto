import { useTranslation } from 'react-i18next'
import { Link } from 'react-router'

import { Money } from '@/components/Price'
import { useLanguage } from '@/hooks/useLanguage'
import { useNow } from '@/hooks/useNow'
import { cx } from '@/lib/cx'
import { formatTime, groupByDay } from '@/lib/dates'
import { parseMoney } from '@/lib/money'

import { HISTORY_LENGTH, type CourierOrder } from './api'
import { StatusPill } from './StatusPill'

const endOf = (order: CourierOrder) => order.ended_at ?? order.created_at

/** Past deliveries day by day, with the cash collected each day. */
export function DeliveryHistory({ orders }: { orders: CourierOrder[] }) {
  const { t } = useTranslation()
  const language = useLanguage()
  const days = groupByDay(orders, endOf, useNow(), language)

  return (
    <div className="space-y-6">
      {days.map((day, index) => {
        const delivered = day.items.filter((order) => order.status !== 'cancelled')
        // The list stops at a fixed length: its oldest day may be incomplete.
        const partial = orders.length >= HISTORY_LENGTH && index === days.length - 1
        return (
          <section key={day.key} aria-label={day.title}>
            <div className="mb-3 flex items-baseline justify-between gap-3">
              <h2 className="text-lg font-bold">{day.title}</h2>
              {!partial && (
                <p className="text-sm text-muted">
                  {t('courier.deliveredCount', { count: delivered.length })}{' '}
                  <Money
                    cents={delivered.reduce((sum, order) => sum + parseMoney(order.total), 0)}
                    className="font-bold whitespace-nowrap text-foreground"
                  />
                </p>
              )}
            </div>
            <ul className="space-y-2">
              {day.items.map((order) => (
                <HistoryRow key={order.id} order={order} />
              ))}
            </ul>
          </section>
        )
      })}
    </div>
  )
}

function HistoryRow({ order }: { order: CourierOrder }) {
  const { t } = useTranslation()
  const language = useLanguage()
  const cancelled = order.status === 'cancelled'

  return (
    <li>
      <Link
        to={`/livreur/orders/${order.id}`}
        className="flex items-center gap-3 rounded-card bg-surface px-4 py-3"
      >
        <time
          dateTime={endOf(order)}
          className="w-12 shrink-0 self-start pt-0.5 text-sm text-muted tabular-nums"
        >
          {formatTime(endOf(order), language)}
        </time>
        <span className="min-w-0 flex-1">
          <bdi className="block truncate font-semibold">{order.customer_name}</bdi>
          <bdi className="block truncate text-sm text-muted">
            {order.delivery_zone_name || order.delivery_address}
          </bdi>
          {cancelled && order.cancellation_reason && (
            <bdi className="block truncate text-sm text-danger">
              {order.cancellation_note || t(`courier.reason.${order.cancellation_reason}`)}
            </bdi>
          )}
        </span>
        <span className="flex shrink-0 flex-col items-end gap-1">
          <Money
            cents={parseMoney(order.total)}
            className={cx('font-bold', cancelled && 'text-muted line-through')}
          />
          <StatusPill status={order.status} />
        </span>
      </Link>
    </li>
  )
}
