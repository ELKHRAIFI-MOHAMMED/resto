import { useQuery } from '@tanstack/react-query'
import { Check, Wand2 } from 'lucide-react'
import { useTranslation } from 'react-i18next'

import { Button } from '@/components/ui/Button'
import { Sheet } from '@/components/ui/Sheet'
import { ErrorState, Skeleton } from '@/components/ui/StateMessage'
import { cx } from '@/lib/cx'
import { ApiError } from '@/services/api'

import { couriersApi, type AdminOrderSummary } from './api'
import { FormError } from './ui'
import { useAssignCourier } from './useAssignCourier'

type OrderRef = Pick<AdminOrderSummary, 'id' | 'delivery_zone' | 'courier'>

/** Gives an order to a courier in one press; those who can take it come first. */
export function CourierPicker({ order, onClose }: { order: OrderRef; onClose: () => void }) {
  const { t } = useTranslation()
  const { data, isPending, isError, error, refetch } = useQuery({
    queryKey: ['admin', 'couriers'],
    queryFn: couriersApi.list,
  })
  const assign = useAssignCourier(order.id, onClose)
  const noneAvailable =
    assign.error instanceof ApiError && assign.error.code === 'no_courier_available'

  const couriers = (data ?? [])
    .filter((courier) => courier.is_active)
    .map((courier) => ({
      ...courier,
      servesZone: order.delivery_zone !== null && courier.zones.includes(order.delivery_zone),
      name: [courier.first_name, courier.last_name].filter(Boolean).join(' ') || courier.email,
    }))
    .sort(
      (a, b) =>
        Number(b.is_on_duty) - Number(a.is_on_duty) ||
        Number(b.servesZone) - Number(a.servesZone) ||
        a.active_orders - b.active_orders,
    )

  return (
    <Sheet title={t('admin.orders.chooseCourier')} onClose={onClose}>
      {isPending ? (
        <Skeleton className="h-40 rounded-card" />
      ) : isError ? (
        <ErrorState error={error} onRetry={() => void refetch()} />
      ) : couriers.length === 0 ? (
        <p className="py-6 text-center text-muted">{t('admin.orders.noCouriers')}</p>
      ) : (
        <div className="space-y-3">
          <Button
            variant="brand"
            className="w-full"
            disabled={assign.isPending}
            onClick={() => assign.mutate('auto')}
          >
            <Wand2 aria-hidden className="size-4" />
            {t('admin.orders.autoAssign')}
          </Button>
          {noneAvailable ? (
            <p role="alert" className="text-sm font-medium text-danger">
              {t('admin.orders.noCourierAvailable')}
            </p>
          ) : (
            <FormError error={assign.error} />
          )}
          <ul className="space-y-2">
            {couriers.map((courier) => {
              const current = courier.id === order.courier
              return (
                <li key={courier.id}>
                  <button
                    type="button"
                    disabled={assign.isPending || current}
                    onClick={() => assign.mutate(courier.id)}
                    className="flex min-h-16 w-full items-center gap-3 rounded-card bg-surface px-4 py-2.5 text-start transition-colors enabled:hover:bg-surface-raised disabled:opacity-60"
                  >
                    <span
                      aria-hidden
                      className={cx(
                        'size-2.5 shrink-0 rounded-full',
                        courier.is_on_duty ? 'bg-open' : 'bg-border',
                      )}
                    />
                    <span className="min-w-0 flex-1">
                      <bdi className="block truncate font-semibold">{courier.name}</bdi>
                      <span className="block text-sm text-muted">
                        {[
                          courier.is_on_duty
                            ? t('admin.couriers.onDuty')
                            : t('admin.couriers.offDuty'),
                          courier.servesZone && t('admin.orders.servesZone'),
                          t('admin.orders.courierLoad', { count: courier.active_orders }),
                        ]
                          .filter(Boolean)
                          .join(', ')}
                      </span>
                    </span>
                    {current && <Check aria-hidden className="size-5 shrink-0" />}
                  </button>
                </li>
              )
            })}
          </ul>
        </div>
      )}
    </Sheet>
  )
}
