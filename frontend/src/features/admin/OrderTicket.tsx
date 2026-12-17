import { Bike, Clock, MapPin, MessageCircle, Phone, Store } from 'lucide-react'
import { useId, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link, useLocation } from 'react-router'

import { Money } from '@/components/Price'
import { Button } from '@/components/ui/Button'
import { buttonClassName } from '@/components/ui/buttonClassName'
import { useLanguage } from '@/hooks/useLanguage'
import { cx } from '@/lib/cx'
import { formatDateTime, formatSince, minutesSince } from '@/lib/dates'
import { formatMoney, parseMoney } from '@/lib/money'

import type { AdminOrderSummary } from './api'
import { CourierPicker } from './CourierPicker'
import { STATUS_STYLE } from './status'
import { TicketContents } from './TicketContents'
import { FormError } from './ui'
import { useChangeStatus } from './useChangeStatus'

/** A customer still waiting for an answer after this long gets a highlighted clock. */
const LATE_AFTER_MINUTES = 15
/** How long a handled ticket stays in place, stamped, before it leaves the list. */
const STAMP_MS = 1600

/**
 * An open order as a kitchen ticket: what to check above the tear line, what
 * to do below it. Every ticket has the same height, so the buttons are always
 * at the same place; the dishes adapt to the room left. The band on top wears
 * the colour of the status. The reference opens the full page for the rest.
 */
export function OrderTicket({ order, now }: { order: AdminOrderSummary; now: number }) {
  const { t } = useTranslation()
  const language = useLanguage()
  const location = useLocation()
  const referenceId = useId()
  const {
    change,
    isPending,
    error,
    movedTo: stamp,
  } = useChangeStatus(order, { listDelayMs: STAMP_MS })

  const page = {
    to: `/admin/orders/${order.id}`,
    state: { back: `${location.pathname}${location.search}` },
  }
  const status = stamp ?? order.status
  const { solid, icon: StatusIcon } = STATUS_STYLE[status]
  const isDelivery = order.order_type === 'delivery'
  const TypeIcon = isDelivery ? Bike : Store
  const late = status === 'pending' && minutesSince(order.created_at, now) >= LATE_AFTER_MINUTES
  const next = order.allowed_statuses.find((value) => value !== 'cancelled')
  // Once confirmed, a delivery belongs to its courier: the next steps come from their app.
  const toPickUp = isDelivery && ['confirmed', 'preparing'].includes(order.status)
  const needsCourier = toPickUp && !order.courier_name
  const withCourier =
    isDelivery && Boolean(order.courier_name) && (toPickUp || order.status === 'out_for_delivery')
  const canCancel = order.allowed_statuses.includes('cancelled') && order.status !== 'delivered'
  const [choosing, setChoosing] = useState(false)
  const address = [order.delivery_address, order.city].filter(Boolean).join(', ')
  const deliveryFee = parseMoney(order.delivery_fee)
  const discount = parseMoney(order.discount_amount)
  const extras = [
    deliveryFee > 0 &&
      t('admin.orders.includingDelivery', { amount: formatMoney(deliveryFee, language) }),
    discount > 0 &&
      t('admin.orders.includingDiscount', { amount: formatMoney(discount, language) }),
  ].filter(Boolean)

  return (
    <article
      aria-labelledby={referenceId}
      className="flex h-[38rem] flex-col overflow-hidden rounded-card bg-surface"
    >
      <header
        className={cx(
          'flex shrink-0 items-center justify-between gap-2 py-2.5 ps-4 pe-2.5 transition-colors',
          solid,
        )}
      >
        <p className="flex min-w-0 items-center gap-2 font-bold">
          <StatusIcon aria-hidden className="size-5 shrink-0" />
          <span className="truncate">{t(`admin.status.${status}`)}</span>
        </p>
        <time
          dateTime={order.created_at}
          title={formatDateTime(order.created_at, language)}
          className={cx(
            'flex shrink-0 items-center gap-1.5 rounded-full px-2.5 py-1 text-sm font-semibold [word-spacing:0.12em]',
            late && 'bg-on-status-pending text-status-pending',
          )}
        >
          <Clock aria-hidden className="size-4" />
          {formatSince(order.created_at, now, language) ?? t('admin.orders.justNow')}
        </time>
      </header>

      <div className="shrink-0 px-4 pt-4 pb-2">
        <div className="flex items-baseline justify-between gap-3">
          <p className="min-w-0 truncate text-lg leading-tight font-bold">
            <bdi>{order.customer_name}</bdi>
          </p>
          <Link
            id={referenceId}
            {...page}
            dir="ltr"
            className="-my-3 shrink-0 py-3 text-sm font-semibold text-accent hover:underline"
          >
            {order.reference}
          </Link>
        </div>
        <p className="mt-1.5 flex items-center gap-1.5 text-sm font-semibold">
          <TypeIcon aria-hidden className="size-4 shrink-0 text-muted" />
          <span className="truncate">
            {t(`admin.orders.${order.order_type}`)}{' '}
            <bdi className="font-normal">{order.delivery_zone_name}</bdi>
          </span>
        </p>
        {isDelivery && (
          <p className="mt-1 flex items-start gap-1.5 text-sm">
            <MapPin aria-hidden className="mt-0.5 size-4 shrink-0 text-muted" />
            <bdi title={address} className="line-clamp-3 min-w-0 break-words">
              {address}
            </bdi>
          </p>
        )}
      </div>

      <TicketContents order={order} />

      {/* The tear line: two notches and a dashed rule. */}
      <div aria-hidden className="relative h-5 shrink-0 overflow-hidden">
        <span className="absolute -start-2.5 top-0 size-5 rounded-full bg-background" />
        <span className="absolute -end-2.5 top-0 size-5 rounded-full bg-background" />
        <span className="absolute inset-x-4 top-1/2 border-t-2 border-dashed border-border" />
      </div>

      <footer className="shrink-0 px-4 pt-1 pb-4">
        <div className="flex items-center justify-between gap-3">
          <p className="min-w-0 text-sm leading-tight text-muted">
            {t('admin.orders.total')}
            {extras.length > 0 && <span className="block text-xs">{extras.join(', ')}</span>}
          </p>
          <Money
            cents={parseMoney(order.total)}
            className="font-price shrink-0 text-2xl leading-none"
          />
        </div>
        {(order.courier_name || needsCourier) && (
          <div className="mt-2 flex items-baseline gap-3 text-sm">
            <span className="text-muted">{t('admin.orders.courier')}</span>
            <bdi className={cx('ms-auto truncate font-semibold', needsCourier && 'text-danger')}>
              {order.courier_name ?? t('admin.orders.nobody')}
            </bdi>
            {toPickUp && order.courier_name && !stamp && (
              <button
                type="button"
                aria-describedby={referenceId}
                onClick={() => setChoosing(true)}
                className="-my-3 shrink-0 py-3 font-semibold text-accent hover:underline"
              >
                {t('admin.orders.change')}
              </button>
            )}
          </div>
        )}

        {stamp ? (
          // As tall as the buttons it replaces.
          <div className="mt-3 flex h-25 items-center justify-center">
            <p
              className={cx(
                '-rotate-3 rounded-lg border-4 px-4 py-2 font-display text-2xl',
                STATUS_STYLE[stamp].outline,
              )}
            >
              {t(`admin.status.${stamp}`)}
            </p>
          </div>
        ) : (
          <div className="mt-3 space-y-2">
            <FormError error={error} />
            <div className="grid grid-cols-2 gap-2">
              <a
                href={`https://wa.me/${order.customer_phone.replace(/\D/g, '')}`}
                target="_blank"
                rel="noopener noreferrer"
                aria-describedby={referenceId}
                className={buttonClassName('secondary', 'sm', 'min-h-11')}
              >
                <MessageCircle aria-hidden className="size-4" />
                {t('admin.orders.whatsApp')}
              </a>
              <a
                href={`tel:${order.customer_phone}`}
                title={order.customer_phone}
                aria-describedby={referenceId}
                className={buttonClassName('secondary', 'sm', 'min-h-11')}
              >
                <Phone aria-hidden className="size-4" />
                {t('admin.orders.call')}
              </a>
            </div>
            <div className="flex gap-2">
              {canCancel && (
                <Button
                  variant="ghost"
                  size="sm"
                  className="shrink-0 text-danger!"
                  disabled={isPending}
                  aria-label={t('admin.statusAction.cancelled')}
                  aria-describedby={referenceId}
                  onClick={() => change('cancelled')}
                >
                  {t('admin.common.cancel')}
                </Button>
              )}
              {withCourier ? (
                <p className="flex min-h-12 min-w-0 flex-1 items-center justify-center rounded-full bg-surface-raised px-3 text-center text-sm leading-tight font-semibold">
                  {t(toPickUp ? 'admin.orders.waitingCourier' : 'admin.orders.courierOnTheWay')}
                </p>
              ) : needsCourier ? (
                <Button
                  className="min-w-0 flex-1 px-3!"
                  aria-describedby={referenceId}
                  onClick={() => setChoosing(true)}
                >
                  {t('admin.orders.chooseCourier')}
                </Button>
              ) : next ? (
                <Button
                  className="min-w-0 flex-1 px-3!"
                  disabled={isPending}
                  aria-describedby={referenceId}
                  onClick={() => change(next)}
                >
                  {t(`admin.statusAction.${next}`)}
                </Button>
              ) : null}
            </div>
          </div>
        )}
      </footer>
      {choosing && <CourierPicker order={order} onClose={() => setChoosing(false)} />}
    </article>
  )
}
