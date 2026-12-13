import { useTranslation } from 'react-i18next'

import { Skeleton } from '@/components/ui/StateMessage'
import { ProductCard } from '@/features/menu/ProductCard'
import { useProducts } from '@/hooks/useCatalog'

import { SectionHeading } from './SectionHeading'

/** The dishes the restaurant marked as featured. */
export function FeaturedDishes() {
  const { t } = useTranslation()
  const { data: featured, isPending } = useProducts({ featured: true })

  if (!isPending && !featured?.length) return null

  return (
    <section
      aria-labelledby="featured-title"
      className="mx-auto w-full max-w-7xl px-4 pt-16 sm:px-6"
    >
      <SectionHeading
        id="featured-title"
        title={t('home.featuredTitle')}
        action={{ to: '/menu', label: t('home.fullMenu') }}
      />
      <div className="grid gap-3 md:grid-cols-3 md:gap-5 lg:grid-cols-4">
        {isPending
          ? Array.from({ length: 4 }, (_, index) => (
              <Skeleton key={index} className="h-36 rounded-card md:h-80" />
            ))
          : featured
              .slice(0, 8)
              .map((product) => <ProductCard key={product.id} product={product} />)}
      </div>
    </section>
  )
}
