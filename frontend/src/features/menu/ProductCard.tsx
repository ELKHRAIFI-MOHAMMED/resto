import { Plus } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router'

import { Price } from '@/components/Price'
import { ProductImage } from '@/components/ProductImage'
import { simpleCartLine, useAddToCart } from '@/features/cart/useAddToCart'
import { cx } from '@/lib/cx'
import { discountPercent } from '@/lib/discount'
import type { ProductSummary } from '@/types/catalog'

interface ProductCardProps {
  product: ProductSummary
  /** "responsive": a row on phones, a tile from md. "tile": always a tile. */
  layout?: 'responsive' | 'tile'
  priority?: boolean
}

/**
 * A dish: photo, name, short description and price. One tap adds a dish that
 * has no options; dishes with sizes or extras open their page.
 */
export function ProductCard({
  product,
  layout = 'responsive',
  priority = false,
}: ProductCardProps) {
  const { t } = useTranslation()
  const addToCart = useAddToCart()
  const unavailable = !product.is_available
  const discount = discountPercent(product.price, product.sale_price)
  const tile = layout === 'tile'
  const href = `/menu/${product.slug}`

  const quickAction = unavailable ? null : product.has_options ? (
    <Link
      to={href}
      aria-label={t('menu.chooseLabel', { name: product.name })}
      className="relative z-10 flex size-10 items-center justify-center rounded-full bg-cta text-on-cta shadow-float transition-transform active:scale-95"
    >
      <Plus aria-hidden className="size-5" strokeWidth={2.5} />
    </Link>
  ) : (
    <button
      type="button"
      onClick={() => addToCart(simpleCartLine(product))}
      aria-label={t('menu.addLabel', { name: product.name })}
      className="relative z-10 flex size-10 items-center justify-center rounded-full bg-cta text-on-cta shadow-float transition-transform active:scale-95"
    >
      <Plus aria-hidden className="size-5" strokeWidth={2.5} />
    </button>
  )

  return (
    <article
      aria-labelledby={`product-${product.id}`}
      className={cx(
        'group relative flex overflow-hidden rounded-card bg-surface transition-shadow hover:shadow-float',
        tile ? 'flex-col-reverse' : 'flex-row md:flex-col-reverse',
      )}
    >
      <div
        className={cx(
          'flex min-w-0 flex-1 flex-col',
          tile ? 'p-4' : 'py-4 ps-4 pe-3 md:p-4',
          unavailable && 'opacity-60',
        )}
      >
        <h3 id={`product-${product.id}`} className="text-base leading-snug font-bold">
          <Link
            to={href}
            className="after:absolute after:inset-0 after:content-[''] focus-visible:outline-none"
          >
            {product.name}
          </Link>
        </h3>
        {product.description && (
          <p className="mt-1 line-clamp-2 text-sm text-muted">{product.description}</p>
        )}
        <div className="mt-auto flex items-center gap-2 pt-3">
          <Price
            amount={product.effective_price}
            original={product.is_on_sale ? product.price : null}
            className="text-lg"
          />
          {unavailable && (
            <span className="ms-auto rounded-full bg-surface-raised px-2.5 py-1 text-xs font-semibold text-muted">
              {t('common.unavailable')}
            </span>
          )}
        </div>
      </div>

      <div
        className={cx(
          'relative shrink-0',
          tile
            ? 'aspect-[4/3] w-full'
            : 'my-3 me-3 size-28 sm:size-32 md:m-0 md:aspect-[4/3] md:size-auto md:w-full',
        )}
      >
        <ProductImage
          src={product.image}
          alt=""
          loading={priority ? 'eager' : 'lazy'}
          sizes="(min-width: 1024px) 25vw, (min-width: 768px) 33vw, 128px"
          className={cx(
            'size-full transition-transform duration-500 group-hover:scale-[1.03]',
            tile ? '' : 'rounded-xl md:rounded-none',
            unavailable && 'grayscale',
          )}
        />
        <div className="absolute start-2 top-2 flex flex-wrap gap-1">
          {discount && (
            <span className="font-price rounded-full bg-promo px-2 py-0.5 text-sm text-on-promo">
              −{discount}%
            </span>
          )}
          {product.is_featured && !discount && (
            <span className="hidden rounded-full bg-surface/95 px-2.5 py-0.5 text-xs font-semibold text-foreground sm:inline">
              {t('menu.recommended')}
            </span>
          )}
        </div>
        <div className="absolute end-2 bottom-2">{quickAction}</div>
      </div>
    </article>
  )
}
