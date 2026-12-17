import { OfferChoices } from '@/components/OfferChoices'
import { Money } from '@/components/Price'
import { ProductImage } from '@/components/ProductImage'
import { cx } from '@/lib/cx'
import { parseMoney } from '@/lib/money'
import { summarizeChoices } from '@/lib/offers'

import type { AdminOrderItem } from './api'

/** `single` is one dish filling its box; the others are rows with a smaller and smaller photo. */
export type DishSize = 'single' | 'large' | 'normal' | 'small' | 'tiny'

const PHOTO: Record<DishSize, string> = {
  single: 'h-0 min-h-28 w-full grow rounded-2xl',
  large: 'size-24 rounded-2xl',
  normal: 'size-15 rounded-xl',
  small: 'size-12 rounded-xl',
  tiny: 'size-9 rounded-lg',
}

const optionsOf = (item: AdminOrderItem) =>
  [item.variant_name, ...item.addons.map((addon) => `+ ${addon.addon_name}`)]
    .filter(Boolean)
    .join(', ')

/**
 * The dishes of an order as the customer saw them: photo, quantity, options.
 * A quantity above one and a special request stand out: they are what gets missed.
 */
export function OrderDishes({
  items,
  showPrices = false,
  size = 'normal',
}: {
  items: AdminOrderItem[]
  showPrices?: boolean
  size?: DishSize
}) {
  const single = size === 'single'

  return (
    <ul className={cx(single ? 'flex grow flex-col' : size === 'tiny' ? 'space-y-2' : 'space-y-3')}>
      {items.map((item) => {
        const options = optionsOf(item)
        const choices = summarizeChoices(item.choices)
        const nameOnly = !options && !choices.length && !item.special_instructions
        return (
          <li
            key={item.id}
            data-dish
            className={cx(
              'flex gap-3',
              single ? 'grow flex-col' : nameOnly && !showPrices ? 'items-center' : 'items-start',
            )}
          >
            <ProductImage
              src={item.image}
              alt=""
              width={96}
              height={96}
              className={cx('shrink-0', PHOTO[size])}
            />
            <div className={cx('min-w-0', !single && 'flex-1')}>
              <p
                className={cx(
                  'flex items-baseline gap-2 leading-snug font-bold',
                  (single || size === 'large') && 'text-lg',
                  size === 'tiny' && 'text-sm',
                )}
              >
                <bdi
                  dir="ltr"
                  className={cx(
                    'font-price shrink-0 leading-none',
                    size === 'tiny' ? 'text-base' : 'text-lg',
                    item.quantity > 1
                      ? 'rounded-md bg-cta px-1.5 py-0.5 text-on-cta'
                      : 'text-muted',
                  )}
                >
                  {item.quantity}×
                </bdi>
                <bdi className="min-w-0 break-words">{item.product_name}</bdi>
              </p>
              {options && (
                <p className="mt-0.5 text-sm text-muted">
                  <bdi>{options}</bdi>
                </p>
              )}
              <OfferChoices
                summary={choices}
                className={cx('mt-0.5', size === 'tiny' && 'text-xs!')}
              />
              {item.special_instructions && (
                <p className="mt-1.5 rounded-lg bg-cta/25 px-2.5 py-1.5 text-sm font-semibold break-words">
                  <bdi>{item.special_instructions}</bdi>
                </p>
              )}
            </div>
            {showPrices && (
              <div className="shrink-0 pt-0.5 text-end">
                <Money cents={parseMoney(item.line_total)} className="font-semibold" />
                {item.quantity > 1 && (
                  <p className="text-xs text-muted">
                    <bdi dir="ltr">{item.quantity}×</bdi>{' '}
                    <Money cents={parseMoney(item.unit_price)} />
                  </p>
                )}
              </div>
            )}
          </li>
        )
      })}
    </ul>
  )
}
