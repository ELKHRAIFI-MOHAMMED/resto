import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { ChevronLeft, MessageCircle, Navigation, Phone } from 'lucide-react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link, useNavigate, useParams } from 'react-router'

import { OfferChoices } from '@/components/OfferChoices'
import { Money } from '@/components/Price'
import { Button } from '@/components/ui/Button'
import { buttonClassName } from '@/components/ui/buttonClassName'
import { ErrorState, Skeleton } from '@/components/ui/StateMessage'
import { useLanguage } from '@/hooks/useLanguage'
import { cx } from '@/lib/cx'
import { formatDateTime } from '@/lib/dates'
import { formatMoney, parseMoney } from '@/lib/money'
import { summarizeChoices } from '@/lib/offers'
import { useToastStore } from '@/store/toast'

import { courierApi, directionsUrl, type CancellationReason } from '../api'
import { CancelSheet } from '../CancelSheet'
import { StatusPill } from '../StatusPill'

export function CourierOrderPage() {
  const { id } = useParams()
  const orderId = Number(id)
  const { t } = useTranslation()
  const language = useLanguage()
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const showToast = useToastStore((state) => state.show)
  const {
    data: order,
    isPending,
    isError,
    error,
    refetch,
  } = useQuery({
    queryKey: ['courier', 'order', orderId],
    queryFn: () => courierApi.order(orderId),
    refetchInterval: 20_000, // the restaurant may cancel it meanwhile
  })

  const [cancelling, setCancelling] = useState(false)
  // Lists, and the order itself: after a refusal it shows where it really stands.
  const refresh = () => queryClient.invalidateQueries({ queryKey: ['courier'] })
  const pickup = useMutation({
    mutationFn: () => courierApi.pickup(orderId),
    onSuccess: (updated) => {
      queryClient.setQueryData(['courier', 'order', orderId], updated)
      void refresh()
      showToast({ message: t('courier.pickedUp') })
    },
    onError: () => void refresh(),
  })
  const deliver = useMutation({
    mutationFn: () => courierApi.deliver(orderId),
    onSuccess: () => {
      void refresh()
      showToast({ message: t('courier.delivered') })
      navigate('/livreur')
    },
    onError: () => void refresh(),
  })
  const cancel = useMutation({
    mutationFn: ({ reason, note }: { reason: CancellationReason; note: string }) =>
      courierApi.cancel(orderId, reason, note),
    onSuccess: () => {
      void refresh()
      showToast({ message: t('courier.cancelled') })
      navigate('/livreur')
    },
    onError: () => void refresh(),
  })

  if (isPending) return <Skeleton className="h-96" />
  if (isError) return <ErrorState error={error} onRetry={() => void refetch()} />

  const phone = order.customer_phone.replace(/\D/g, '')
  const amount = formatMoney(parseMoney(order.total), language)
  const failed = pickup.error ?? deliver.error

  return (
    <div className="space-y-5 pb-24">
      <Link
        to="/livreur"
        className="inline-flex min-h-10 items-center gap-1 text-sm font-semibold text-muted hover:text-foreground"
      >
        <ChevronLeft aria-hidden className="size-4 rtl:-scale-x-100" />
        {t('courier.back')}
      </Link>
      <div className="flex items-baseline justify-between gap-4">
        <h1 className="font-display text-2xl whitespace-nowrap" dir="ltr">
          {order.reference}
        </h1>
        <StatusPill status={order.status} />
      </div>

      <section
        className={cx('rounded-panel p-5', order.ended_at ? 'bg-surface' : 'bg-cta text-on-cta')}
      >
        <p className="text-sm font-semibold">
          {order.status === 'cancelled'
            ? t('courier.notCollected')
            : order.ended_at
              ? t('courier.collected')
              : t('courier.toCollect')}
        </p>
        <p
          className={cx(
            'font-price mt-1 text-5xl',
            order.status === 'cancelled' && 'text-muted line-through',
          )}
        >
          <Money cents={parseMoney(order.total)} />
        </p>
        {order.ended_at && (
          <p className="mt-3 text-sm text-muted">
            {t(`courier.status.${order.status}`)}{' '}
            <time dateTime={order.ended_at}>{formatDateTime(order.ended_at, language)}</time>
          </p>
        )}
        {order.cancellation_reason && (
          <p className="mt-1 font-semibold text-danger">
            {t(`courier.reason.${order.cancellation_reason}`)}
            {order.cancellation_note && (
              <bdi className="block break-words">{order.cancellation_note}</bdi>
            )}
          </p>
        )}
      </section>

      <section className="space-y-2 rounded-panel bg-surface p-5">
        <p className="text-lg font-bold">
          <bdi>{order.customer_name}</bdi>
        </p>
        <p className="text-muted">
          <bdi dir="auto">
            {order.delivery_address}, {order.city}
          </bdi>
        </p>
        {order.delivery_zone_name && (
          <p className="text-sm text-muted">{order.delivery_zone_name}</p>
        )}
        <div className="grid grid-cols-3 gap-2 pt-3">
          <a
            href={`tel:${order.customer_phone}`}
            className={buttonClassName('secondary', 'sm', 'min-h-11 px-2!')}
          >
            <Phone aria-hidden className="size-4 shrink-0" />
            {t('courier.call')}
          </a>
          <a
            href={`https://wa.me/${phone}`}
            target="_blank"
            rel="noopener noreferrer"
            className={buttonClassName('secondary', 'sm', 'min-h-11 px-2!')}
          >
            <MessageCircle aria-hidden className="size-4 shrink-0" />
            {t('courier.whatsapp')}
          </a>
          <a
            href={directionsUrl(order)}
            target="_blank"
            rel="noopener noreferrer"
            className={buttonClassName('secondary', 'sm', 'min-h-11 px-2!')}
          >
            <Navigation aria-hidden className="size-4 shrink-0" />
            {t('courier.directions')}
          </a>
        </div>
      </section>

      {order.customer_notes && (
        <section className="rounded-card bg-promo/10 p-4">
          <p className="text-sm font-semibold text-promo">{t('courier.notes')}</p>
          <p className="mt-1 font-medium">{order.customer_notes}</p>
        </section>
      )}

      <ul className="divide-y divide-border rounded-panel bg-surface px-5">
        {order.items.map((item) => (
          <li key={item.id} className="py-3">
            <span className="font-bold">
              {item.quantity}× {item.product_name}
            </span>
            {(item.variant_name || item.addons.length > 0) && (
              <span className="block text-sm text-muted">
                {[item.variant_name, ...item.addons.map((addon) => `+ ${addon.addon_name}`)]
                  .filter(Boolean)
                  .join(', ')}
              </span>
            )}
            <OfferChoices summary={summarizeChoices(item.choices)} />
            {item.special_instructions && (
              <span className="block text-sm text-muted italic">{item.special_instructions}</span>
            )}
          </li>
        ))}
      </ul>

      {failed && (
        <p role="alert" className="text-sm text-danger">
          {t('courier.error')}
        </p>
      )}
      {(order.status === 'confirmed' || order.status === 'preparing') && (
        <div className="pb-safe fixed inset-x-0 bottom-0 z-30 border-t border-border bg-surface px-4 pt-3">
          <Button
            size="lg"
            className="mx-auto w-full max-w-xl"
            disabled={pickup.isPending}
            onClick={() => pickup.mutate()}
          >
            {t('courier.pickup')}
          </Button>
        </div>
      )}
      {order.status === 'out_for_delivery' && (
        <div className="pb-safe fixed inset-x-0 bottom-0 z-30 border-t border-border bg-surface px-4 pt-3">
          <div className="mx-auto flex max-w-xl gap-2">
            <Button
              size="lg"
              variant="danger"
              className="px-5!"
              disabled={deliver.isPending || cancel.isPending}
              onClick={() => setCancelling(true)}
            >
              {t('courier.cancel')}
            </Button>
            <Button
              size="lg"
              className="min-w-0 flex-1"
              disabled={deliver.isPending || cancel.isPending}
              onClick={() => {
                if (
                  window.confirm(
                    t('courier.deliverConfirm', { reference: order.reference, amount }),
                  )
                ) {
                  deliver.mutate()
                }
              }}
            >
              {t('courier.deliver')}
            </Button>
          </div>
        </div>
      )}
      {cancelling && order.status === 'out_for_delivery' && (
        <CancelSheet
          busy={cancel.isPending}
          failed={cancel.isError}
          onCancelOrder={(reason, note) => cancel.mutate({ reason, note })}
          onClose={() => setCancelling(false)}
        />
      )}
    </div>
  )
}
