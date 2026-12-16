import { useTranslation } from 'react-i18next'

import { Skeleton } from '@/components/ui/StateMessage'
import { DishGroup } from '@/features/menu/Dish'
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
      className="mx-auto w-full max-w-7xl px-4 pt-16 sm:px-6 sm:pt-24"
    >
      <SectionHeading
        id="featured-title"
        title={t('home.featuredTitle')}
        action={{ to: '/menu', label: t('home.fullMenu') }}
      />
      {isPending ? (
        <div className="grid grid-cols-2 gap-4 md:grid-cols-4 md:gap-6">
          <Skeleton className="col-span-2 h-80 rounded-card" />
          <Skeleton className="h-80 rounded-card" />
          <Skeleton className="h-80 rounded-card" />
        </div>
      ) : (
        <DishGroup products={featured.slice(0, 7)} showRecommended={false} />
      )}
    </section>
  )
}
