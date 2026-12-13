import { useTranslation } from 'react-i18next'
import { Link } from 'react-router'

import { ProductImage } from '@/components/ProductImage'
import { Skeleton } from '@/components/ui/StateMessage'
import { useCategories, useProducts } from '@/hooks/useCatalog'

import { SectionHeading } from './SectionHeading'

/** "What are you craving?": one photo tile per menu section. */
export function CategoryRail() {
  const { t } = useTranslation()
  const categories = useCategories()
  const products = useProducts()

  if (categories.isError || categories.data?.length === 0) return null

  // A category without its own photo borrows the first dish photo it contains.
  const photoOf = (categoryId: number, image: string | null) =>
    image ??
    products.data?.find((product) => product.category.id === categoryId && product.image)?.image ??
    null

  return (
    <section
      aria-labelledby="categories-title"
      className="mx-auto w-full max-w-7xl px-4 pt-14 sm:px-6"
    >
      <SectionHeading
        id="categories-title"
        title={t('home.categoriesTitle')}
        action={{ to: '/menu', label: t('home.fullMenu') }}
      />
      <ul className="-mx-4 flex snap-x scroll-px-4 scrollbar-none gap-3 overflow-x-auto px-4 pb-2 sm:mx-0 sm:grid sm:grid-cols-4 sm:px-0 lg:grid-cols-6">
        {categories.isPending
          ? Array.from({ length: 6 }, (_, index) => (
              <li key={index} className="w-32 shrink-0 sm:w-auto">
                <Skeleton className="aspect-square w-full rounded-card" />
              </li>
            ))
          : categories.data.map((category) => (
              <li key={category.id} className="w-32 shrink-0 snap-start sm:w-auto">
                <Link to={`/menu?category=${category.slug}`} className="group block">
                  <ProductImage
                    src={photoOf(category.id, category.image)}
                    alt=""
                    className="aspect-square w-full rounded-card transition-transform duration-300 group-hover:scale-[1.03]"
                  />
                  <span className="mt-2 block font-bold group-hover:text-accent">
                    {category.name}
                  </span>
                  <span className="block text-sm text-muted">
                    {t('home.dishCount', { count: category.product_count })}
                  </span>
                </Link>
              </li>
            ))}
      </ul>
    </section>
  )
}
