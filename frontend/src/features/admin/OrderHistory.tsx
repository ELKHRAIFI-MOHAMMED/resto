import { Fragment } from 'react'
import { useTranslation } from 'react-i18next'
import { Link, useLocation } from 'react-router'

import { Money } from '@/components/Price'
import { ProductImage } from '@/components/ProductImage'
import { useLanguage } from '@/hooks/useLanguage'
import { cx } from '@/lib/cx'
import { formatTime, groupByDay } from '@/lib/dates'
import { parseMoney } from '@/lib/money'

import type { AdminOrderSummary } from './api'
import { StatusBadge } from './ui'

const PHOTOS_SHOWN = 3

/** Closed orders, day by day: what was ordered, by whom, for how much. */
export function OrderHistory({ orders, now }: { orders: AdminOrderSummary[]; now: number }) {
  const language = useLanguage()
  const days = groupByDay(orders, (order) => order.created_at, now, language)

  return (
    <div className="space-y-8">
      {days.map((day) => (
        <section key={day.key} aria-label={day.title}>
          <h2 className="mb-3 text-lg font-bold">{day.title}</h2>
          <ul className="space-y-2">
            {day.items.map((order) => (
              <HistoryRow key={order.id} order={order} />
            ))}
          </ul>
        </section>
      ))}
    </div>
  )
}

function HistoryRow({ order }: { order: AdminOrderSummary }) {
  const { t } = useTranslation()
  const language = useLanguage()
  const location = useLocation()

  return (
    <li>
      <Link
        to={`/admin/orders/${order.id}`}
        state={{ back: `${location.pathname}${location.search}` }}
        className="flex min-h-25 items-center gap-4 rounded-card bg-surface p-3 pe-4 transition-colors hover:bg-surface-raised sm:min-h-0"
      >
        {/* A fixed width keeps the dishes aligned from row to row. */}
        <span aria-hidden className="flex w-12 shrink-0 sm:w-28">
          {order.items.slice(0, PHOTOS_SHOWN).map((item, index) => (
            <span
              key={item.id}
              className={cx(
                'size-12 shrink-0 overflow-hidden rounded-xl ring-2 ring-surface',
                index > 0 && '-ms-4 hidden sm:block',
              )}
            >
              <ProductImage src={item.image} alt="" width={48} height={48} className="size-full" />
            </span>
          ))}
        </span>
        <span className="min-w-0 flex-1">
          <span className="line-clamp-2 leading-snug font-semibold sm:line-clamp-1">
            {/* Isolated one by one: names are in the customer's language, Arabic included. */}
            {order.items.map((item, index) => (
              <Fragment key={item.id}>
                {index > 0 && ', '}
                <bdi dir="ltr">{item.quantity}×</bdi> <bdi>{item.product_name}</bdi>
              </Fragment>
            ))}
          </span>
          <span className="mt-0.5 flex gap-x-3 overflow-hidden text-sm whitespace-nowrap text-muted">
            <time dateTime={order.created_at} className="tabular-nums">
              {formatTime(order.created_at, language)}
            </time>
            <bdi className="truncate">{order.customer_name}</bdi>
            {order.cancellation_reason && (
              <bdi className="truncate text-danger">
                {order.cancellation_note || t(`admin.orders.reason.${order.cancellation_reason}`)}
              </bdi>
            )}
            <bdi className="hidden sm:inline">
              {order.delivery_zone_name || t(`admin.orders.${order.order_type}`)}
            </bdi>
            <bdi dir="ltr" className="hidden sm:inline">
              {order.reference}
            </bdi>
          </span>
        </span>
        <span className="flex shrink-0 flex-col items-end gap-1">
          <Money
            cents={parseMoney(order.total)}
            className={cx('font-bold', order.status === 'cancelled' && 'text-muted line-through')}
          />
          <StatusBadge status={order.status} />
        </span>
      </Link>
    </li>
  )
}
