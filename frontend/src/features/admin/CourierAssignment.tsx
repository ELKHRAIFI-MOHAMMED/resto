import { Phone } from 'lucide-react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'

import { Button } from '@/components/ui/Button'

import type { AdminOrderDetail } from './api'
import { CourierPicker } from './CourierPicker'
import { FormError, Section } from './ui'
import { useAssignCourier } from './useAssignCourier'

const OVER = ['delivered', 'completed', 'cancelled']

/** Who delivers the order, and a way to change it until they leave with it. */
export function CourierAssignment({ order }: { order: AdminOrderDetail }) {
  const { t } = useTranslation()
  const [choosing, setChoosing] = useState(false)
  const unassign = useAssignCourier(order.id)
  const locked = OVER.includes(order.status) || Boolean(order.picked_up_at)

  return (
    <Section title={t('admin.orders.courier')}>
      <p className="text-base font-semibold">
        {order.courier_name ? (
          <bdi>{order.courier_name}</bdi>
        ) : (
          <span className={locked ? 'text-muted' : 'text-danger'}>
            {t('admin.orders.unassignedFilter')}
          </span>
        )}
      </p>
      {order.courier_phone && (
        <a
          href={`tel:${order.courier_phone}`}
          className="inline-flex min-h-11 items-center gap-2 text-sm text-accent hover:underline"
        >
          <Phone aria-hidden className="size-4" />
          <bdi dir="ltr">{order.courier_phone}</bdi>
        </a>
      )}

      {!locked && (
        <div className="mt-4 space-y-3">
          <div className="flex flex-wrap gap-2">
            <Button
              size="sm"
              variant={order.courier ? 'secondary' : 'primary'}
              onClick={() => setChoosing(true)}
            >
              {t(order.courier ? 'admin.orders.changeCourier' : 'admin.orders.chooseCourier')}
            </Button>
            {order.courier && (
              <Button
                size="sm"
                variant="ghost"
                disabled={unassign.isPending}
                onClick={() => unassign.mutate(null)}
              >
                {t('admin.orders.unassign')}
              </Button>
            )}
          </div>
          <FormError error={unassign.error} />
        </div>
      )}
      {choosing && <CourierPicker order={order} onClose={() => setChoosing(false)} />}
    </Section>
  )
}
