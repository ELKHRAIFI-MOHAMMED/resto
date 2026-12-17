import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useRef } from 'react'
import { useTranslation } from 'react-i18next'

import { ApiError } from '@/services/api'
import { useToastStore } from '@/store/toast'

import { ordersApi, type AdminOrderSummary, type NextStatus } from './api'

type OrderRef = Pick<AdminOrderSummary, 'id' | 'reference' | 'status'>

/**
 * Moves an order to its next status, from the list or from its own page.
 * `listDelayMs` leaves the lists as they are for a moment, so that an order
 * does not vanish (and the next one slide under the pointer) mid-click.
 */
export function useChangeStatus(order: OrderRef, { listDelayMs = 0 } = {}) {
  const { t } = useTranslation()
  const queryClient = useQueryClient()
  const showToast = useToastStore((state) => state.show)

  // A double click fires twice before the buttons are drawn as disabled.
  const sending = useRef(false)

  const refreshLists = () => queryClient.invalidateQueries({ queryKey: ['admin', 'orders'] })

  const mutation = useMutation({
    mutationFn: (status: NextStatus) => ordersApi.setStatus(order.id, status),
    onMutate: () => ({ from: order.status }),
    onSettled: () => {
      sending.current = false
    },
    onSuccess: (updated) => {
      queryClient.setQueryData(['admin', 'order', order.id], updated)
      void queryClient.invalidateQueries({ queryKey: ['admin', 'order-counts'] })
      void queryClient.invalidateQueries({ queryKey: ['admin', 'dashboard'] })
      if (listDelayMs) setTimeout(() => void refreshLists(), listDelayMs)
      else void refreshLists()
      const status = t(`admin.status.${updated.status}`)
      if (updated.status !== 'confirmed' || updated.order_type !== 'delivery')
        showToast({ message: t('admin.orders.statusUpdated', { status }) })
      else if (updated.courier_name)
        showToast({ message: t('admin.orders.confirmedFor', { name: updated.courier_name }) })
      else
        showToast({
          message: t('admin.orders.confirmedNoCourier'),
          action: { label: t('admin.orders.chooseCourier'), to: `/admin/orders/${order.id}` },
        })
    },
    onError: (error) => {
      // Someone else moved it first: show where it stands now.
      if (error instanceof ApiError && error.code === 'invalid_status_transition') {
        void queryClient.invalidateQueries({ queryKey: ['admin', 'order', order.id] })
        void queryClient.invalidateQueries({ queryKey: ['admin', 'order-counts'] })
        void refreshLists()
        showToast({ message: t('admin.orders.alreadyChanged') })
      }
    },
  })

  const change = (status: NextStatus) => {
    if (sending.current) return
    if (
      status === 'cancelled' &&
      !window.confirm(t('admin.orders.cancelConfirm', { reference: order.reference }))
    )
      return
    sending.current = true
    mutation.mutate(status)
  }

  return {
    change,
    isPending: mutation.isPending,
    error: mutation.error,
    /** The new status, until the order passed in has caught up with it. */
    movedTo: mutation.data && mutation.context?.from === order.status ? mutation.data.status : null,
  }
}
