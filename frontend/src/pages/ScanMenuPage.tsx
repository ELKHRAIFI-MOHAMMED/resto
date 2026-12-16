import { useMemo, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { Link, ScrollRestoration, useSearchParams } from 'react-router'

import { CartBar } from '@/components/CartBar'
import { DemoNotice } from '@/components/DemoNotice'
import { Toaster } from '@/components/Toaster'
import { ErrorState, Skeleton } from '@/components/ui/StateMessage'
import { OpenStatus } from '@/features/home/OpenStatus'
import { DishGroup, type Ground } from '@/features/menu/Dish'
import { groupByCategory } from '@/features/menu/groupProducts'
import { DishSheet } from '@/features/scan/DishSheet'
import { OfferStrip } from '@/features/scan/OfferStrip'
import { SectionTabs } from '@/features/scan/SectionTabs'
import { useBrand } from '@/hooks/useBrand'
import { useCategories, useOffers, useProducts, useRestaurant } from '@/hooks/useCatalog'
import { LANGUAGE_META, SUPPORTED_LANGUAGES } from '@/i18n/languages'
import { cx } from '@/lib/cx'
import type { ProductSummary, Restaurant } from '@/types/catalog'

/** The colour of each menu section, in turn: you always know where you are. */
const GROUNDS: Ground[] = ['cta', 'brand', 'page']
const GROUND_CLASS: Record<Ground, string> = {
  cta: 'bg-cta text-on-cta',
  brand: 'bg-brand text-on-brand',
  page: 'bg-background text-foreground',
}

const OFFERS_ID = 'offres'

/**
 * The menu a table QR code opens (/carte). Made for a phone held in one hand
 * at the table: no site header, the first dishes within one thumb-scroll, one
 * colour per section, and each dish opens in a sheet over the menu.
 */
export function ScanMenuPage() {
  const { t } = useTranslation()
  const [params] = useSearchParams()
  const { data: restaurant } = useRestaurant()
  const categories = useCategories()
  const products = useProducts()
  const { data: offers } = useOffers()
  useBrand(restaurant)

  const sections = useMemo(
    () => groupByCategory(products.data ?? [], categories.data ?? []),
    [products.data, categories.data],
  )
  const name = restaurant?.name ?? ''
  const canOrder = Boolean(
    restaurant?.is_accepting_orders && (restaurant.delivery_enabled || restaurant.pickup_enabled),
  )
  const pending = products.isPending || categories.isPending
  const failed = products.isError || categories.isError
  const hasOffers = Boolean(offers?.length)
  const tabs = [
    ...(hasOffers ? [{ id: OFFERS_ID, name: t('offers.title') }] : []),
    ...sections.map(({ category }) => ({ id: category.slug, name: category.name })),
  ]
  const openDish = params.get('plat')

  return (
    <div className="flex min-h-dvh flex-col bg-background">
      <title>{name ? t('scan.metaTitle', { name }) : t('menu.title')}</title>
      <meta name="description" content={t('menu.metaDescription')} />
      {/* The same dishes as /menu, laid out for the table: search engines keep /menu. */}
      <meta name="robots" content="noindex, follow" />

      {restaurant?.demo_mode && <DemoNotice />}
      <Cover restaurant={restaurant} />

      {tabs.length > 1 && <SectionTabs sections={tabs} />}

      <main id="main" className="flex-1">
        {pending ? (
          <ScanSkeleton />
        ) : failed ? (
          <ErrorState
            className="px-4"
            error={products.error ?? categories.error}
            onRetry={() => {
              void products.refetch()
              void categories.refetch()
            }}
          />
        ) : sections.length === 0 ? (
          <p className="px-4 py-16 font-display text-3xl">{t('menu.empty')}</p>
        ) : (
          <>
            {hasOffers && (
              <Layer
                compact
                id={OFFERS_ID}
                title={t('offers.title')}
                ground="page"
                depth={sections.length}
              >
                <OfferStrip offers={offers ?? []} />
              </Layer>
            )}
            {sections.map(({ category, products: dishes }, index) => {
              const ground = GROUNDS[index % GROUNDS.length] ?? 'page'
              return (
                <Layer
                  key={category.id}
                  id={category.slug}
                  title={category.name}
                  intro={category.description}
                  ground={ground}
                  depth={sections.length - 1 - index}
                >
                  <DishGroup
                    products={dishes}
                    ground={ground}
                    canOrder={canOrder}
                    dishLink={dishSheetLink}
                  />
                </Layer>
              )
            })}
          </>
        )}
      </main>

      <ScanFooter restaurant={restaurant} />
      <CartBar everywhere />
      {openDish && <DishSheet key={openDish} slug={openDish} canOrder={canOrder} />}
      <Toaster />
      <ScrollRestoration />
    </div>
  )
}

/** A dish opens over the menu; the phone's back button closes it. */
const dishSheetLink = (product: ProductSummary) => ({
  search: `?plat=${encodeURIComponent(product.slug)}`,
})

function Cover({ restaurant }: { restaurant?: Restaurant }) {
  const { t, i18n } = useTranslation()
  return (
    <header className="crisp-edge z-30 bg-brand text-on-brand">
      <div className="mx-auto w-full max-w-5xl px-4 pt-3 pb-8 sm:px-6 sm:pt-8 sm:pb-12">
        <div role="group" aria-label={t('language.label')} className="-ms-3 flex">
          {SUPPORTED_LANGUAGES.map((language) => {
            const active = i18n.resolvedLanguage === language
            return (
              <button
                key={language}
                type="button"
                lang={language}
                aria-pressed={active}
                onClick={() => void i18n.changeLanguage(language)}
                className={cx(
                  'min-h-11 px-3 font-semibold underline-offset-[6px] focus-visible:outline-current',
                  active ? 'underline decoration-cta decoration-[3px]' : 'opacity-85',
                )}
              >
                {LANGUAGE_META[language].nativeName}
              </button>
            )
          })}
        </div>
        {restaurant ? (
          <h1 className="font-sign mt-3 text-[clamp(3.75rem,18.5vw,8rem)] leading-[0.82] text-balance break-words">
            {/* The same letters as the sign outside, in every language. */}
            <bdi>{restaurant.name}</bdi>
          </h1>
        ) : (
          <Skeleton className="mt-4 h-32 w-3/4 bg-on-brand/15" />
        )}
        {restaurant?.tagline && <p className="mt-3 text-lg">{restaurant.tagline}</p>}
        <div className="mt-3">
          <OpenStatus inverse />
        </div>
      </div>
    </header>
  )
}

function Layer({
  id,
  title,
  intro,
  ground,
  depth,
  compact = false,
  children,
}: {
  id: string
  title: string
  intro?: string
  ground: Ground
  /** Layers stack like a burger: each one sits on the next. */
  depth: number
  /** Shorter, so that the first dishes show without scrolling. */
  compact?: boolean
  children: ReactNode
}) {
  return (
    <section
      id={id}
      aria-labelledby={`${id}-title`}
      style={{ zIndex: depth }}
      className={cx('crisp-edge crisp-under scroll-mt-12', GROUND_CLASS[ground])}
    >
      <div
        className={cx(
          'mx-auto w-full max-w-5xl px-4 sm:px-6',
          compact ? 'pt-7 pb-9 sm:pt-12 sm:pb-14' : 'pt-12 pb-14 sm:pt-16 sm:pb-20',
        )}
      >
        <h2
          id={`${id}-title`}
          className={cx(
            'font-display text-balance',
            compact ? 'text-4xl sm:text-6xl' : 'text-6xl sm:text-7xl',
          )}
        >
          {title}
        </h2>
        {intro && <p className="mt-3 max-w-prose text-lg opacity-90">{intro}</p>}
        <div className={compact ? 'mt-4 sm:mt-7' : 'mt-7'}>{children}</div>
      </div>
    </section>
  )
}

function ScanFooter({ restaurant }: { restaurant?: Restaurant }) {
  const { t } = useTranslation()
  return (
    // Room at the bottom for the cart bar.
    <footer className="mx-auto w-full max-w-5xl px-4 pt-10 pb-28 sm:px-6">
      <ul className="flex flex-wrap gap-x-6 gap-y-1 font-semibold">
        <li>
          <Link
            to="/"
            className="inline-flex min-h-11 items-center underline decoration-2 underline-offset-[6px]"
          >
            {t('scan.website')}
          </Link>
        </li>
        {restaurant?.phone && (
          <li>
            <a
              href={`tel:${restaurant.phone}`}
              className="inline-flex min-h-11 items-center underline decoration-2 underline-offset-[6px]"
            >
              {t('home.call')}
            </a>
          </li>
        )}
      </ul>
      {restaurant?.demo_mode && <p className="mt-4 text-sm text-muted">{t('demo.footer')}</p>}
    </footer>
  )
}

function ScanSkeleton() {
  return (
    <div className="mx-auto w-full max-w-5xl px-4 pt-12 sm:px-6">
      <Skeleton className="h-14 w-56" />
      <div className="mt-7 grid grid-cols-2 gap-4">
        <Skeleton className="col-span-2 h-64 rounded-card" />
        <Skeleton className="h-56 rounded-card" />
        <Skeleton className="h-56 rounded-card" />
      </div>
    </div>
  )
}
