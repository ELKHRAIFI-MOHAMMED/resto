import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'

import { useToastStore } from '@/store/toast'

import { ordersApi } from './api'

/** What to do with an order's courier: a given one, the best one, or none. */
export type CourierChoice = number | 'auto' | null

export function useAssignCourier(orderId: number, onDone?: () => void) {
  const { t } = useTranslation()
  const queryClient = useQueryClient()
  const showToast = useToastStore((state) => state.show)

  return useMutation({
    mutationFn: (choice: CourierChoice) =>
      choice === 'auto' ? ordersApi.autoAssign(orderId) : ordersApi.assignCourier(orderId, choice),
    onSuccess: (updated) => {
      queryClient.setQueryData(['admin', 'order', orderId], updated)
      void queryClient.invalidateQueries({ queryKey: ['admin', 'orders'] })
      void queryClient.invalidateQueries({ queryKey: ['admin', 'couriers'] })
      showToast({
        message: updated.courier_name
          ? t('admin.orders.assigned', { name: updated.courier_name })
          : t('admin.orders.unassignedDone'),
      })
      onDone?.()
    },
  })
}
