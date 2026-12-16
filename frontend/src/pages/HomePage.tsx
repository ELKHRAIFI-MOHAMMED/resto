import { useEffect } from 'react'
import { useTranslation } from 'react-i18next'
import { useLocation } from 'react-router'

import { CategoryBoard } from '@/features/home/CategoryBoard'
import { FeaturedDishes } from '@/features/home/FeaturedDishes'
import { Hero } from '@/features/home/Hero'
import { VisitUs } from '@/features/home/VisitUs'
import { OffersSection } from '@/features/offers/OffersSection'
import { useOpeningHours, useRestaurant } from '@/hooks/useCatalog'
import { scrollBehavior } from '@/lib/scroll'
import { restaurantStructuredData } from '@/lib/structuredData'

export function HomePage() {
  const { t } = useTranslation()
  const { hash } = useLocation()
  const { data: restaurant } = useRestaurant()
  const { data: hours } = useOpeningHours()
  const name = restaurant?.name ?? t('brand.name')
  const tagline = restaurant?.tagline || t('brand.tagline')
  const description =
    restaurant?.meta_description || restaurant?.description || t('home.metaDescription')
  const shareImage = restaurant?.share_image ?? restaurant?.hero_image ?? null

  // React Router does not scroll to #anchors by itself.
  useEffect(() => {
    if (!hash) return
    const target = document.getElementById(hash.slice(1))
    target?.scrollIntoView({ behavior: scrollBehavior(), block: 'start' })
  }, [hash, restaurant])

  return (
    <>
      <title>{`${name} | ${tagline}`}</title>
      <meta name="description" content={description} />
      <meta property="og:title" content={name} />
      <meta property="og:description" content={description} />
      <meta property="og:type" content="restaurant" />
      {shareImage && <meta property="og:image" content={shareImage} />}
      {restaurant?.demo_mode && <meta name="robots" content="noindex, nofollow" />}
      {restaurant && hours && (
        <script type="application/ld+json">
          {JSON.stringify(restaurantStructuredData(restaurant, hours, window.location.origin))}
        </script>
      )}

      <Hero />
      <div className="crisp-edge bg-background pb-20 sm:pb-28">
        <FeaturedDishes />
      </div>
      <CategoryBoard />
      <OffersSection className="mx-auto w-full max-w-7xl px-4 pt-16 sm:px-6 sm:pt-24" />
      <VisitUs />
    </>
  )
}
