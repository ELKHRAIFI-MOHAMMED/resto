import { ArrowLeft, ChevronRight } from 'lucide-react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router'

import { Price } from '@/components/Price'
import { ProductImage } from '@/components/ProductImage'
import { ButtonLink } from '@/components/ui/Button'
import { EmptyState, ErrorState, Skeleton } from '@/components/ui/StateMessage'
import { ProductOptionsForm } from '@/features/products/ProductOptionsForm'
import { useProduct, useRestaurant } from '@/hooks/useCatalog'
import { cx } from '@/lib/cx'
import { discountPercent } from '@/lib/discount'
import { ApiError } from '@/services/api'
import { useCartStore } from '@/store/cart'
import type { ProductDetail } from '@/types/catalog'

export function ProductPage() {
  const { slug = '' } = useParams()
  const { t } = useTranslation()
  const { data: product, isPending, isError, error, refetch } = useProduct(slug)

  if (isPending) return <ProductSkeleton />

  if (isError) {
    if (error instanceof ApiError && error.status === 404) {
      return (
        <div className="mx-auto w-full max-w-6xl px-4 py-16 sm:px-6">
          <title>{`${t('product.notFoundTitle')} | ${t('brand.name')}`}</title>
          <meta name="robots" content="noindex" />
          <EmptyState
            title={t('product.notFoundTitle')}
            hint={t('product.notFoundText')}
            action={<ButtonLink to="/menu">{t('menu.title')}</ButtonLink>}
          />
        </div>
      )
    }
    return (
      <div className="mx-auto w-full max-w-6xl px-4 py-16 sm:px-6">
        <ErrorState error={error} onRetry={() => void refetch()} />
      </div>
    )
  }

  return <ProductView key={product.id} product={product} />
}

function ProductView({ product }: { product: ProductDetail }) {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const { data: restaurant } = useRestaurant()
  const photos = [product.image, ...product.images.map((item) => item.image)].filter(
    (src): src is string => Boolean(src),
  )
  const [photoIndex, setPhotoIndex] = useState(0)
  const description = product.description || t('product.metaFallback', { name: product.name })
  const discount = discountPercent(product.price, product.sale_price)
  // `?edit=<line key>` opens the form on a cart line, to change its options.
  const [searchParams] = useSearchParams()
  const editKey = searchParams.get('edit')
  const editing = useCartStore((state) =>
    editKey
      ? state.lines.find((line) => line.key === editKey && line.productId === product.id)
      : undefined,
  )

  return (
    <div className="mx-auto w-full max-w-7xl pb-32 md:px-6 md:pt-8 md:pb-24">
      <title>{`${product.name} | ${restaurant?.name ?? t('brand.name')}`}</title>
      <meta name="description" content={description} />
      <meta property="og:title" content={product.name} />
      <meta property="og:description" content={description} />
      {product.image && <meta property="og:image" content={product.image} />}
      {restaurant?.demo_mode && <meta name="robots" content="noindex, nofollow" />}

      <nav aria-label={t('nav.breadcrumb')} className="mb-6 hidden text-sm text-muted md:block">
        <ol className="flex flex-wrap items-center gap-2">
          <li>
            <Link to="/menu" className="hover:text-foreground">
              {t('menu.title')}
            </Link>
          </li>
          <li aria-hidden>
            <ChevronRight className="size-4 rtl:-scale-x-100" />
          </li>
          <li>
            <Link to={`/menu?category=${product.category.slug}`} className="hover:text-foreground">
              {product.category.name}
            </Link>
          </li>
        </ol>
      </nav>

      <div className="grid grid-cols-1 md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] md:gap-10 lg:gap-16">
        <div className="md:sticky md:top-24 md:self-start">
          <div className="relative">
            <ProductImage
              src={photos[photoIndex] ?? null}
              alt={product.name}
              loading="eager"
              fetchPriority="high"
              sizes="(min-width: 768px) 50vw, 100vw"
              className="aspect-[4/3] w-full md:aspect-square md:rounded-panel"
            />
            <button
              type="button"
              onClick={() => (window.history.length > 1 ? navigate(-1) : navigate('/menu'))}
              aria-label={t('product.back')}
              className="absolute start-4 top-4 flex size-11 items-center justify-center rounded-full bg-surface/95 text-foreground shadow-float md:hidden"
            >
              <ArrowLeft aria-hidden className="size-5 rtl:-scale-x-100" />
            </button>
            {discount && (
              <span className="font-price absolute end-4 top-4 rounded-full bg-promo px-3 py-1 text-lg text-on-promo">
                −{discount}%
              </span>
            )}
          </div>
          {photos.length > 1 && (
            <div className="mt-3 flex gap-2 px-4 md:px-0">
              {photos.map((src, index) => (
                <button
                  key={src}
                  type="button"
                  onClick={() => setPhotoIndex(index)}
                  aria-label={t('product.showPhoto', { index: index + 1 })}
                  aria-pressed={index === photoIndex}
                  className={cx(
                    'overflow-hidden rounded-xl ring-2 transition',
                    index === photoIndex
                      ? 'ring-brand'
                      : 'opacity-70 ring-transparent hover:opacity-100',
                  )}
                >
                  <ProductImage src={src} alt="" width={64} height={64} className="size-16" />
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="relative -mt-6 rounded-t-panel bg-background px-4 pt-6 md:mt-0 md:rounded-none md:px-0 md:pt-0">
          <p className="text-sm font-semibold text-accent">{product.category.name}</p>
          <h1 className="mt-1 font-display text-3xl leading-tight sm:text-4xl lg:text-5xl">
            {product.name}
          </h1>
          <p className="mt-3 text-2xl">
            <Price
              amount={product.effective_price}
              original={product.is_on_sale ? product.price : null}
            />
          </p>
          {product.description && (
            <p className="mt-4 max-w-prose text-lg text-muted">{product.description}</p>
          )}
          <div className="mt-8">
            {editing && (
              <p
                role="status"
                className="mb-6 flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 rounded-card bg-brand/10 px-4 py-3 text-sm font-medium"
              >
                {t('product.editing')}
                <Link
                  to="/cart"
                  className="text-accent underline underline-offset-4 hover:text-foreground"
                >
                  {t('product.cancelEdit')}
                </Link>
              </p>
            )}
            <ProductOptionsForm key={editing?.key ?? 'new'} product={product} editing={editing} />
          </div>
        </div>
      </div>
    </div>
  )
}

function ProductSkeleton() {
  return (
    <div className="mx-auto grid w-full max-w-7xl grid-cols-1 gap-8 pb-16 md:grid-cols-2 md:px-6 md:pt-8">
      <Skeleton className="aspect-[4/3] w-full rounded-none md:aspect-square md:rounded-panel" />
      <div className="space-y-4 px-4 md:px-0">
        <Skeleton className="h-4 w-24" />
        <Skeleton className="h-12 w-3/4" />
        <Skeleton className="h-7 w-24" />
        <Skeleton className="h-20 w-full" />
        <Skeleton className="h-40 w-full rounded-card" />
      </div>
    </div>
  )
}
