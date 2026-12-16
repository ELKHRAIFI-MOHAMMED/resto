import { ShoppingBag } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { Link, useLocation } from 'react-router'

import { Money } from '@/components/Price'
import { useCountBump } from '@/hooks/useCountBump'
import { cx } from '@/lib/cx'
import { selectItemCount, selectSubtotalCents, useCartStore } from '@/store/cart'

/** Pages that already show the cart's total or their own action bar. */
const HIDDEN_ON = [/^\/cart(\/|$)/, /^\/checkout/, /^\/order\//, /^\/menu\/.+/, /^\/offres\/.+/]

/**
 * Phones: the cart stays one thumb-tap away at the bottom of the screen as
 * soon as it holds something. `everywhere` keeps it on large screens too, for
 * pages without the site header.
 */
export function CartBar({ everywhere = false }: { everywhere?: boolean }) {
  const { t } = useTranslation()
  const { pathname } = useLocation()
  const count = useCartStore(selectItemCount)
  const subtotal = useCartStore(selectSubtotalCents)
  const bump = useCountBump(count)

  if (count === 0 || HIDDEN_ON.some((pattern) => pattern.test(pathname))) return null

  return (
    <div
      className={cx(
        'pb-safe pointer-events-none fixed inset-x-0 bottom-0 z-40 px-3 pt-2',
        !everywhere && 'md:hidden',
      )}
    >
      <Link
        to="/cart"
        className="pointer-events-auto mx-auto flex min-h-14 max-w-xl items-center gap-3 rounded-full bg-cta px-5 text-on-cta shadow-float"
      >
        <span
          className={cx(
            'flex size-8 items-center justify-center rounded-full bg-on-cta text-cta',
            bump && 'animate-bump',
          )}
        >
          <ShoppingBag aria-hidden className="size-4" strokeWidth={2.25} />
        </span>
        <span className="flex-1 font-semibold">
          {t('cartBar.view')}
          <span className="ms-2 text-sm font-medium opacity-80">{t('cart.items', { count })}</span>
        </span>
        <Money cents={subtotal} className="font-price text-lg" />
      </Link>
    </div>
  )
}
