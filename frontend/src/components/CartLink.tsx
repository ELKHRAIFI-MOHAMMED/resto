import { ShoppingBag } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router'

import { Money } from '@/components/Price'
import { useCountBump } from '@/hooks/useCountBump'
import { cx } from '@/lib/cx'
import { selectItemCount, selectSubtotalCents, useCartStore } from '@/store/cart'

export function CartLink() {
  const { t } = useTranslation()
  const count = useCartStore(selectItemCount)
  const subtotal = useCartStore(selectSubtotalCents)
  const bump = useCountBump(count)

  return (
    <Link
      to="/cart"
      aria-label={t('nav.cartLabel', { count })}
      className={cx(
        'relative flex h-11 items-center gap-2 rounded-full ps-3 pe-3 transition-colors',
        count > 0
          ? 'bg-brand text-on-brand hover:bg-[color-mix(in_oklab,var(--color-brand)_85%,black)]'
          : 'text-foreground hover:bg-surface-raised',
      )}
    >
      <ShoppingBag aria-hidden className={cx('size-5', bump && 'animate-bump')} strokeWidth={2} />
      {count > 0 && (
        <span aria-hidden className="flex items-center gap-2 text-sm font-semibold tabular-nums">
          {count}
          <span className="hidden h-4 w-px bg-current/30 lg:block" />
          <Money cents={subtotal} className="font-price hidden lg:inline" />
        </span>
      )}
    </Link>
  )
}
