import {
  Ban,
  Bike,
  Check,
  ChefHat,
  CircleCheckBig,
  Hourglass,
  PackageCheck,
  ShoppingBag,
  type LucideIcon,
} from 'lucide-react'

import type { OrderStatus } from './api'

/**
 * One colour and one icon per status, the same on every admin screen. The
 * status is always written too: colour only makes it quicker to find.
 */
export const STATUS_STYLE: Record<
  OrderStatus,
  { solid: string; outline: string; icon: LucideIcon }
> = {
  pending: {
    solid: 'bg-status-pending text-on-status-pending',
    outline: 'border-status-pending',
    icon: Hourglass,
  },
  confirmed: {
    solid: 'bg-status-confirmed text-on-status',
    outline: 'border-status-confirmed',
    icon: Check,
  },
  preparing: {
    solid: 'bg-status-preparing text-on-status',
    outline: 'border-status-preparing',
    icon: ChefHat,
  },
  ready: {
    solid: 'bg-status-ready text-on-status',
    outline: 'border-status-ready',
    icon: ShoppingBag,
  },
  out_for_delivery: {
    solid: 'bg-status-delivery text-on-status',
    outline: 'border-status-delivery',
    icon: Bike,
  },
  delivered: {
    solid: 'bg-status-delivered text-on-status',
    outline: 'border-status-delivered',
    icon: PackageCheck,
  },
  completed: {
    solid: 'bg-status-completed text-on-status',
    outline: 'border-status-completed',
    icon: CircleCheckBig,
  },
  cancelled: {
    solid: 'bg-status-cancelled text-on-status',
    outline: 'border-status-cancelled',
    icon: Ban,
  },
}
