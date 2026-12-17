import { useTranslation } from 'react-i18next'

import { cx } from '@/lib/cx'

import type { CourierOrderStatus } from './api'

/** Same colours as the restaurant's screens. */
const COLOURS: Record<CourierOrderStatus, string> = {
  confirmed: 'bg-status-confirmed',
  preparing: 'bg-status-preparing',
  out_for_delivery: 'bg-status-delivery',
  delivered: 'bg-status-delivered',
  // Closed by the restaurant: for the courier it is simply delivered.
  completed: 'bg-status-delivered',
  cancelled: 'bg-status-cancelled',
}

export function StatusPill({ status }: { status: CourierOrderStatus }) {
  const { t } = useTranslation()
  return (
    <span
      className={cx(
        'rounded-full px-2.5 py-0.5 text-xs font-semibold whitespace-nowrap text-on-status',
        COLOURS[status],
      )}
    >
      {t(`courier.status.${status}`)}
    </span>
  )
}
