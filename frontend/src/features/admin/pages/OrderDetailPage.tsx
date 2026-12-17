import { useQuery } from '@tanstack/react-query'
import { ChevronLeft, MessageCircle, Phone, Printer } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { Link, useLocation, useParams } from 'react-router'

import { Money } from '@/components/Price'
import { Button } from '@/components/ui/Button'
import { buttonClassName } from '@/components/ui/buttonClassName'
import { ErrorState, Skeleton } from '@/components/ui/StateMessage'
import { parseMoney } from '@/lib/money'
import { ApiError } from '@/services/api'

import { ordersApi } from '../api'
import { CourierAssignment } from '../CourierAssignment'
import { KitchenTicket } from '../KitchenTicket'
import { OrderDishes } from '../OrderDishes'
import { OrderTimeline } from '../OrderTimeline'
import { FormError, PageHeader, Section, StatusBadge } from '../ui'
import { useChangeStatus } from '../useChangeStatus'

export function OrderDetailPage() {
  const { id } = useParams()
  const orderId = Number(id)
  const { t } = useTranslation()
  // Back to the stage the order was opened from.
  const back = (useLocation().state as { back?: string } | null)?.back ?? '/admin/orders'

  const {
    data: order,
    isPending,
    isError,
    error,
    refetch,
  } = useQuery({
    queryKey: ['admin', 'order', orderId],
    queryFn: () => ordersApi.get(orderId),
    refetchInterval: 30_000, // the courier moves it from their app
  })

  const changeStatus = useChangeStatus({
    id: orderId,
    reference: order?.reference ?? '',
    status: order?.status ?? 'pending',
  })

  if (isPending) return <Skeleton className="h-96" />
  if (isError) {
    if (error instanceof ApiError && error.status === 404) {
      return (
        <>
          <p className="mb-4 text-lg">{t('admin.orders.notFound')}</p>
          <Link to={back} className="text-accent hover:underline">
            {t('admin.common.back')}
          </Link>
        </>
      )
    }
    return <ErrorState error={error} onRetry={() => void refetch()} />
  }

  const customerDigits = order.customer_phone.replace(/\D/g, '')
  const forward = order.allowed_statuses.filter((status) => status !== 'cancelled')
  const canCancel = order.allowed_statuses.includes('cancelled')
  // These two steps normally come from the courier's app.
  const isCourierStep = forward.some(
    (status) => status === 'out_for_delivery' || status === 'delivered',
  )

  return (
    <>
      <KitchenTicket order={order} />
      <div className="print:hidden">
        <Link
          to={back}
          className="mb-4 inline-flex min-h-10 items-center gap-1 text-sm font-semibold text-muted hover:text-foreground"
        >
          <ChevronLeft aria-hidden className="size-4 rtl:-scale-x-100" />
          {t('admin.common.back')}
        </Link>
        <PageHeader
          title={t('admin.orders.detailTitle', { reference: order.reference })}
          actions={
            <>
              <StatusBadge status={order.status} />
              <Button variant="secondary" size="sm" onClick={() => window.print()}>
                <Printer aria-hidden className="size-4" />
                {t('admin.orders.printTicket')}
              </Button>
            </>
          }
        />

        <div className="grid gap-6 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
          <div className="space-y-6">
            <Section title={t('admin.orders.changeStatus')}>
              {order.allowed_statuses.length ? (
                <>
                  {order.status === 'pending' && (
                    <p className="mb-4 text-sm text-muted">{t('admin.orders.pendingHint')}</p>
                  )}
                  {isCourierStep && (
                    <p className="mb-4 text-sm text-muted">{t('admin.orders.courierStepHint')}</p>
                  )}
                  <div className="flex flex-wrap items-center gap-3">
                    {forward.map((status) => (
                      <Button
                        key={status}
                        variant={isCourierStep ? 'secondary' : 'primary'}
                        size={isCourierStep ? 'md' : 'lg'}
                        disabled={changeStatus.isPending}
                        onClick={() => changeStatus.change(status)}
                      >
                        {t(`admin.statusAction.${status}`)}
                      </Button>
                    ))}
                    {canCancel && (
                      <Button
                        variant="ghost"
                        className="text-danger! sm:ms-auto"
                        disabled={changeStatus.isPending}
                        onClick={() => changeStatus.change('cancelled')}
                      >
                        {t('admin.statusAction.cancelled')}
                      </Button>
                    )}
                  </div>
                  <div className="mt-4">
                    <FormError error={changeStatus.error} />
                  </div>
                </>
              ) : (
                <p className="text-sm text-muted">{t('admin.orders.finalStatus')}</p>
              )}
            </Section>

            <Section title={t('admin.orders.itemsTitle')}>
              <OrderDishes items={order.items} showPrices />
              <dl className="mt-5 space-y-1 border-t border-border pt-4 text-sm">
                <div className="flex justify-between">
                  <dt className="text-muted">{t('admin.orders.subtotal')}</dt>
                  <dd>
                    <Money cents={parseMoney(order.subtotal)} />
                  </dd>
                </div>
                {order.order_type === 'delivery' && (
                  <div className="flex justify-between">
                    <dt className="text-muted">{t('admin.orders.deliveryFee')}</dt>
                    <dd>
                      <Money cents={parseMoney(order.delivery_fee)} />
                    </dd>
                  </div>
                )}
                {parseMoney(order.discount_amount) > 0 && (
                  <div className="flex justify-between">
                    <dt className="text-muted">
                      {t('admin.orders.discount', { code: order.coupon_code })}
                    </dt>
                    <dd>
                      −<Money cents={parseMoney(order.discount_amount)} />
                    </dd>
                  </div>
                )}
                <div className="flex justify-between border-t border-border pt-2 text-lg font-bold">
                  <dt>{t('admin.orders.total')}</dt>
                  <dd>
                    <Money cents={parseMoney(order.total)} />
                  </dd>
                </div>
              </dl>
            </Section>

            <Section title={t('admin.orders.messageTitle')}>
              <pre
                dir="auto"
                className="rounded-card bg-surface-raised p-4 font-sans text-sm whitespace-pre-wrap"
              >
                {order.whatsapp_message}
              </pre>
            </Section>
          </div>

          <div className="space-y-6">
            <Section title={t('admin.orders.history')}>
              <OrderTimeline order={order} />
            </Section>
            {order.order_type === 'delivery' && <CourierAssignment order={order} />}
            <Section title={t('admin.orders.customerTitle')}>
              <dl className="space-y-4 text-sm">
                <div>
                  <dt className="text-muted">{t('admin.orders.customer')}</dt>
                  <dd className="mt-1 text-base">{order.customer_name}</dd>
                  <dd className="text-muted">
                    <bdi dir="ltr">{order.customer_phone}</bdi>
                  </dd>
                </div>
                <div>
                  <dt className="text-muted">{t('admin.orders.type')}</dt>
                  <dd className="mt-1">{t(`admin.orders.${order.order_type}`)}</dd>
                </div>
                {order.order_type === 'delivery' && (
                  <>
                    <div>
                      <dt className="text-muted">{t('admin.orders.address')}</dt>
                      <dd className="mt-1">
                        {/* Latin addresses keep their own order inside Arabic text. */}
                        <bdi dir="auto">
                          {order.delivery_address}, {order.city}
                        </bdi>
                      </dd>
                    </div>
                    <div>
                      <dt className="text-muted">{t('admin.orders.zone')}</dt>
                      <dd className="mt-1">{order.delivery_zone_name}</dd>
                    </div>
                  </>
                )}
                {order.customer_notes && (
                  <div>
                    <dt className="text-muted">{t('admin.orders.notes')}</dt>
                    <dd className="mt-1">{order.customer_notes}</dd>
                  </div>
                )}
                <div>
                  <dt className="text-muted">{t('admin.orders.language')}</dt>
                  <dd className="mt-1 uppercase">{order.language}</dd>
                </div>
              </dl>
              <div className="mt-6 flex flex-col gap-3">
                <a
                  href={`https://wa.me/${customerDigits}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={buttonClassName('primary', 'sm')}
                >
                  <MessageCircle aria-hidden className="size-4" />
                  {t('admin.orders.replyWhatsApp')}
                </a>
                <a
                  href={`tel:${order.customer_phone}`}
                  className={buttonClassName('secondary', 'sm')}
                >
                  <Phone aria-hidden className="size-4" />
                  {t('admin.orders.call')}
                </a>
              </div>
            </Section>
          </div>
        </div>
      </div>
    </>
  )
}
