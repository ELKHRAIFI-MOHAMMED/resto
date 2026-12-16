import { useTranslation } from 'react-i18next'
import { Link } from 'react-router'

import { ProductImage } from '@/components/ProductImage'
import { Skeleton } from '@/components/ui/StateMessage'
import { useCategories, useProducts } from '@/hooks/useCatalog'

/** "What are you craving?": the menu sections in big letters, like a painted board. */
export function CategoryBoard() {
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
      className="crisp-edge crisp-under z-0 bg-cta text-on-cta"
    >
      <div className="mx-auto grid w-full max-w-7xl gap-x-16 gap-y-8 px-4 pt-20 pb-20 sm:px-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,2fr)] lg:pt-28 lg:pb-28">
        <h2
          id="categories-title"
          className="font-display text-5xl text-balance sm:text-6xl lg:text-7xl"
        >
          {t('home.categoriesTitle')}
        </h2>
        <ul className="border-b-2 border-current">
          {categories.isPending
            ? Array.from({ length: 5 }, (_, index) => (
                <li key={index} className="border-t-2 border-current py-5">
                  <Skeleton className="h-12 w-2/3 bg-on-cta/15" />
                </li>
              ))
            : categories.data.map((category) => {
                const photo = photoOf(category.id, category.image)
                return (
                  <li key={category.id} className="border-t-2 border-current">
                    <Link
                      to={`/menu?category=${category.slug}`}
                      className="group flex min-h-20 items-center gap-4 py-3 focus-visible:outline-current sm:min-h-28"
                    >
                      <span className="min-w-0 flex-1 font-display text-[2.6rem] leading-[0.95] transition-transform duration-200 group-hover:translate-x-2 sm:text-6xl lg:text-7xl rtl:group-hover:-translate-x-2">
                        {category.name}
                      </span>
                      <span className="shrink-0 text-sm font-semibold sm:text-base">
                        {t('home.dishCount', { count: category.product_count })}
                      </span>
                      {photo && (
                        <ProductImage
                          src={photo}
                          alt=""
                          width={96}
                          height={96}
                          className="crisp-disc size-16 shrink-0 sm:size-24"
                        />
                      )}
                    </Link>
                  </li>
                )
              })}
        </ul>
      </div>
    </section>
  )
}
