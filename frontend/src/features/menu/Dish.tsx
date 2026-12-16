import { Plus } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { Link, type To } from 'react-router'

import { Price } from '@/components/Price'
import { ProductImage } from '@/components/ProductImage'
import { simpleCartLine, useAddToCart } from '@/features/cart/useAddToCart'
import { cx } from '@/lib/cx'
import { discountPercent } from '@/lib/discount'
import type { ProductSummary } from '@/types/catalog'

/** The colour block a dish sits on; it decides the colour of the add button. */
export type Ground = 'page' | 'brand' | 'cta'

interface DishContext {
  ground?: Ground
  /** Where a dish opens: its page by default, a sheet on the scan menu. */
  dishLink?: (product: ProductSummary) => To
  /** False when the restaurant takes no orders: the menu is only read. */
  canOrder?: boolean
  /** Off where every dish is a recommendation already. */
  showRecommended?: boolean
}

interface DishProps extends DishContext {
  product: ProductSummary
}

const defaultLink = (product: ProductSummary): To => `/menu/${product.slug}`

/** One tap adds a dish that has no options; the others open to be customised. */
function AddButton({
  product,
  ground = 'page',
  dishLink = defaultLink,
  canOrder = true,
}: DishProps) {
  const { t } = useTranslation()
  const addToCart = useAddToCart()
  if (!canOrder || !product.is_available) return null

  const className = cx(
    'relative z-10 flex size-11 shrink-0 items-center justify-center rounded-full transition-transform active:scale-90',
    ground === 'cta' ? 'bg-brand text-on-brand' : 'bg-cta text-on-cta',
  )
  const icon = <Plus aria-hidden className="size-5" strokeWidth={2.75} />

  return product.has_options ? (
    <Link
      to={dishLink(product)}
      // A sheet opens over the menu, which must not move.
      preventScrollReset={dishLink !== defaultLink}
      aria-label={t('menu.chooseLabel', { name: product.name })}
      className={className}
    >
      {icon}
    </Link>
  ) : (
    <button
      type="button"
      onClick={() => addToCart(simpleCartLine(product))}
      aria-label={t('menu.addLabel', { name: product.name })}
      className={className}
    >
      {icon}
    </button>
  )
}

function DishName({
  product,
  dishLink = defaultLink,
  className,
}: DishProps & { className?: string }) {
  return (
    <h3 id={`product-${product.id}`} className={cx('font-display text-balance', className)}>
      <Link
        to={dishLink(product)}
        // A sheet opens over the menu, which must not move.
        preventScrollReset={dishLink !== defaultLink}
        className="after:absolute after:inset-0 after:rounded-card after:content-[''] focus-visible:outline-none focus-visible:after:outline-2 focus-visible:after:outline-offset-4 focus-visible:after:outline-current"
      >
        {product.name}
      </Link>
    </h3>
  )
}

function DishPrice({ product, className }: { product: ProductSummary; className?: string }) {
  return (
    <Price
      onColor
      amount={product.effective_price}
      original={product.is_on_sale ? product.price : null}
      className={className}
    />
  )
}

function Unavailable() {
  const { t } = useTranslation()
  return (
    <span className="inline-block rounded-full bg-foreground px-2.5 py-0.5 text-xs font-semibold text-background">
      {t('common.unavailable')}
    </span>
  )
}

/** A dish with a photo. `lead` gives it the whole width on phones, half on desktop. */
export function DishTile({ lead = false, ...dish }: DishProps & { lead?: boolean }) {
  const { product, showRecommended = true } = dish
  const { t } = useTranslation()
  const discount = discountPercent(product.price, product.sale_price)

  return (
    <article
      aria-labelledby={`product-${product.id}`}
      className={cx('group relative flex flex-col', lead && 'col-span-2')}
    >
      <div className="overflow-hidden rounded-card">
        <ProductImage
          src={product.image}
          alt=""
          sizes={lead ? '(min-width: 768px) 50vw, 100vw' : '(min-width: 768px) 25vw, 50vw'}
          className={cx(
            'w-full transition-transform duration-500 group-hover:scale-[1.03] md:aspect-auto md:h-72 lg:h-80',
            lead ? 'aspect-[4/3]' : 'aspect-[4/5]',
            !product.is_available && 'opacity-60 grayscale',
          )}
        />
      </div>
      {(discount || (product.is_featured && showRecommended)) && (
        <span
          className={cx(
            'absolute start-3 top-3 rounded-full px-2.5 py-0.5',
            discount
              ? 'font-price bg-promo text-base text-on-promo'
              : 'bg-surface text-xs font-semibold text-foreground',
          )}
        >
          {discount ? `−${discount}%` : t('menu.recommended')}
        </span>
      )}
      <div className="mt-3 flex flex-1 items-start gap-3">
        <div className="min-w-0 flex-1">
          <DishName {...dish} className={lead ? 'text-3xl sm:text-4xl' : 'text-2xl'} />
          {product.description && (
            <p
              className={cx(
                'mt-1.5 max-w-prose opacity-85',
                lead ? 'text-base' : 'line-clamp-3 text-sm',
              )}
            >
              {product.description}
            </p>
          )}
          <p className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1">
            <DishPrice product={product} className={lead ? 'text-2xl' : 'text-xl'} />
            {!product.is_available && <Unavailable />}
          </p>
        </div>
        {lead && <AddButton {...dish} />}
      </div>
      {!lead && (
        // Over the bottom corner of the photo, whatever the length of the text below.
        <div className="absolute end-2 top-0 flex aspect-[4/5] w-full items-end justify-end pb-2 md:aspect-auto md:h-72 lg:h-80">
          <AddButton {...dish} />
        </div>
      )}
    </article>
  )
}

/** A dish without a photo: a line of the painted menu board, never an empty picture. */
export function DishRow(dish: DishProps) {
  const { product } = dish
  return (
    <article
      aria-labelledby={`product-${product.id}`}
      className="relative flex items-center gap-3 border-t border-current/20 py-4"
    >
      <div className="min-w-0 flex-1">
        <div className="flex items-baseline gap-2">
          <DishName {...dish} className="text-2xl" />
          <span aria-hidden className="min-w-4 flex-1 border-b-2 border-dotted border-current/40" />
          <DishPrice product={product} className="text-xl" />
        </div>
        {product.description && (
          <p className="mt-1 max-w-prose text-sm opacity-85">{product.description}</p>
        )}
        {!product.is_available && (
          <p className="mt-2">
            <Unavailable />
          </p>
        )}
      </div>
      <AddButton {...dish} />
    </article>
  )
}

/**
 * The dishes of one section: those with a photo as tiles, then the others as
 * board lines. An odd number of photos gets one lead dish, so the two-column
 * phone grid is always full.
 */
export function DishGroup({ products, ...context }: DishContext & { products: ProductSummary[] }) {
  const photos = products.filter((product) => product.image)
  const lines = products.filter((product) => !product.image)
  const lead =
    photos.length % 2 === 1
      ? (photos.find((product) => product.is_featured && product.is_available) ?? photos[0])
      : undefined
  const tiles = photos.filter((product) => product !== lead)
  const sideBySide = photos.length === 1 && lines.length > 0

  return (
    <div className={cx('grid gap-8', sideBySide && 'md:grid-cols-2 md:gap-12')}>
      {photos.length > 0 && (
        <div
          className={cx(
            'grid grid-cols-2 gap-x-4 gap-y-8',
            !sideBySide && 'md:grid-cols-4 md:gap-x-6',
          )}
        >
          {lead && <DishTile lead product={lead} {...context} />}
          {tiles.map((product) => (
            <DishTile key={product.id} product={product} {...context} />
          ))}
        </div>
      )}
      {lines.length > 0 && (
        <div className={cx('content-start', !sideBySide && 'md:grid md:grid-cols-2 md:gap-x-12')}>
          {lines.map((product) => (
            <DishRow key={product.id} product={product} {...context} />
          ))}
        </div>
      )}
    </div>
  )
}
