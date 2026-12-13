import { Search, X } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useSearchParams } from 'react-router'

import { Button } from '@/components/ui/Button'
import { EmptyState, ErrorState, Skeleton } from '@/components/ui/StateMessage'
import { CategoryNav } from '@/features/menu/CategoryNav'
import { groupByCategory } from '@/features/menu/groupProducts'
import { OffersSection } from '@/features/offers/OffersSection'
import { ProductCard } from '@/features/menu/ProductCard'
import { useCategories, useProducts, useRestaurant } from '@/hooks/useCatalog'
import { useDebouncedValue } from '@/hooks/useDebouncedValue'

export function MenuPage() {
  const { t } = useTranslation()
  const [params, setParams] = useSearchParams()
  const activeCategory = params.get('category')
  const [query, setQuery] = useState(params.get('q') ?? '')
  const search = useDebouncedValue(query.trim(), 300)

  // Keep the URL in sync so a filtered menu can be shared or restored.
  useEffect(() => {
    setParams(
      (current) => {
        const next = new URLSearchParams(current)
        if (search) next.set('q', search)
        else next.delete('q')
        return next
      },
      { replace: true },
    )
  }, [search, setParams])

  const categories = useCategories()
  const { data: restaurant } = useRestaurant()
  const products = useProducts(search ? { search } : {})

  const sections = useMemo(() => {
    const visible = (products.data ?? []).filter(
      (product) => !activeCategory || product.category.slug === activeCategory,
    )
    return groupByCategory(visible, categories.data ?? [])
  }, [products.data, categories.data, activeCategory])

  const resultCount = sections.reduce((count, section) => count + section.products.length, 0)

  const selectCategory = (slug: string | null) =>
    setParams((current) => {
      const next = new URLSearchParams(current)
      if (slug) next.set('category', slug)
      else next.delete('category')
      return next
    })

  return (
    <div className="pb-24">
      <title>{`${t('menu.title')} | ${restaurant?.name ?? t('brand.name')}`}</title>
      <meta name="description" content={t('menu.metaDescription')} />
      {restaurant?.demo_mode && <meta name="robots" content="noindex, nofollow" />}

      <header className="mx-auto w-full max-w-7xl px-4 pt-8 pb-5 sm:px-6 sm:pt-12">
        <h1 className="font-display text-4xl sm:text-5xl">{t('menu.title')}</h1>
        <p className="mt-2 text-muted">{t('menu.intro')}</p>
      </header>

      <div className="sticky top-16 z-30 border-b border-border bg-background/95 backdrop-blur-sm">
        <div className="mx-auto flex max-w-7xl flex-col gap-3 px-4 py-3 sm:px-6 lg:flex-row lg:items-center lg:gap-6">
          <div className="relative lg:w-80 lg:shrink-0">
            <label htmlFor="menu-search" className="sr-only">
              {t('menu.searchLabel')}
            </label>
            <Search
              aria-hidden
              className="pointer-events-none absolute start-4 top-1/2 size-[1.125rem] -translate-y-1/2 text-muted"
            />
            <input
              id="menu-search"
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder={t('menu.searchPlaceholder')}
              maxLength={80}
              className="min-h-12 w-full rounded-full border border-border bg-surface ps-11 pe-11 text-[0.9375rem] text-foreground placeholder:text-muted focus:border-accent focus:outline-none [&::-webkit-search-cancel-button]:hidden"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery('')}
                aria-label={t('menu.clearSearch')}
                className="absolute end-2 top-1/2 flex size-9 -translate-y-1/2 items-center justify-center rounded-full text-muted hover:bg-surface-raised hover:text-foreground"
              >
                <X aria-hidden className="size-4" />
              </button>
            )}
          </div>
          {categories.data && (
            <CategoryNav
              categories={categories.data}
              active={activeCategory}
              onSelect={selectCategory}
            />
          )}
        </div>
      </div>

      <div className="mx-auto w-full max-w-7xl px-4 sm:px-6">
        {!search && !activeCategory && <OffersSection className="pt-8" />}

        <div aria-live="polite" aria-busy={products.isFetching}>
          {search && products.data && resultCount > 0 && (
            <p className="pt-6 text-sm font-medium text-muted">
              {t('menu.results', { count: resultCount, query: search })}
            </p>
          )}

          {products.isPending || categories.isPending ? (
            <MenuSkeleton />
          ) : products.isError || categories.isError ? (
            <ErrorState
              error={products.error ?? categories.error}
              onRetry={() => {
                void products.refetch()
                void categories.refetch()
              }}
            />
          ) : resultCount === 0 ? (
            search ? (
              <EmptyState
                title={t('menu.noResults', { query: search })}
                hint={t('menu.noResultsHint')}
                action={
                  <Button variant="secondary" size="sm" onClick={() => setQuery('')}>
                    {t('menu.clearSearch')}
                  </Button>
                }
              />
            ) : (
              <EmptyState title={t('menu.empty')} />
            )
          ) : (
            sections.map(({ category, products: items }) => (
              <section
                key={category.id}
                aria-labelledby={`section-${category.slug}`}
                className="scroll-mt-40 pt-10"
              >
                <div className="mb-4 flex items-baseline gap-3">
                  <h2 id={`section-${category.slug}`} className="font-display text-2xl sm:text-3xl">
                    {category.name}
                  </h2>
                  <span className="text-sm font-semibold text-muted">{items.length}</span>
                </div>
                {category.description && (
                  <p className="-mt-2 mb-4 max-w-xl text-sm text-muted">{category.description}</p>
                )}
                <div className="grid gap-3 md:grid-cols-3 md:gap-5 lg:grid-cols-4">
                  {items.map((product) => (
                    <ProductCard key={product.id} product={product} />
                  ))}
                </div>
              </section>
            ))
          )}
        </div>
      </div>
    </div>
  )
}

function MenuSkeleton() {
  return (
    <div className="pt-10">
      <Skeleton className="mb-4 h-8 w-40" />
      <div className="grid gap-3 md:grid-cols-3 md:gap-5 lg:grid-cols-4">
        {Array.from({ length: 8 }, (_, index) => (
          <Skeleton key={index} className="h-36 rounded-card md:h-80" />
        ))}
      </div>
    </div>
  )
}
