import { useTranslation } from 'react-i18next'
import { Link } from 'react-router'

import { Money } from '@/components/Price'
import { ProductImage } from '@/components/ProductImage'
import { buttonClassName } from '@/components/ui/buttonClassName'
import { SectionHeading } from '@/features/home/SectionHeading'
import { useOffers } from '@/hooks/useCatalog'
import { cx } from '@/lib/cx'
import { parseMoney } from '@/lib/money'
import type { Offer } from '@/types/catalog'

/** What the customer composes, e.g. [3 Burgers] [3 Desserts] [3 Drinks]. */
export function OfferGroupChips({ offer, className }: { offer: Offer; className?: string }) {
  const { t } = useTranslation()
  return (
    <ul className={cx('flex flex-wrap gap-1.5', className)}>
      {offer.groups.map((group) => (
        <li
          key={group.id}
          className="rounded-full bg-surface-raised px-2.5 py-1 text-sm font-semibold"
        >
          {t('offers.groupSummary', { count: group.quantity, group: group.name })}
        </li>
      ))}
    </ul>
  )
}

/** Current offers (packs to compose) as large cards; renders nothing when there are none. */
export function OffersSection({ className }: { className?: string }) {
  const { t } = useTranslation()
  const { data: offers } = useOffers()
  if (!offers?.length) return null

  return (
    <section id="offres" aria-labelledby="offers-title" className={cx('scroll-mt-24', className)}>
      <SectionHeading id="offers-title" title={t('offers.title')} intro={t('offers.intro')} />
      <ul className="-mx-4 flex snap-x scroll-px-4 scrollbar-none gap-4 overflow-x-auto px-4 pb-2 sm:mx-0 sm:grid sm:grid-cols-2 sm:px-0 lg:gap-6">
        {offers.map((offer) => (
          <li key={offer.id} className="w-[86%] shrink-0 snap-start sm:w-auto">
            <article
              className={cx(
                'group relative flex h-full flex-col overflow-hidden rounded-panel bg-surface',
                !offer.is_available && 'opacity-60',
              )}
            >
              <div className="relative">
                <ProductImage
                  src={offer.image}
                  alt=""
                  sizes="(min-width: 640px) 50vw, 86vw"
                  className="aspect-[16/10] w-full transition-transform duration-500 group-hover:scale-[1.02]"
                />
                <span className="absolute end-4 -bottom-7 flex size-20 rotate-[-6deg] flex-col items-center justify-center rounded-full bg-cta text-on-cta shadow-float sm:size-24">
                  <Money
                    cents={parseMoney(offer.price)}
                    className="font-price text-xl leading-none sm:text-2xl"
                  />
                </span>
              </div>
              <div className="flex flex-1 flex-col gap-4 p-5 pe-28 sm:p-6 sm:pe-32">
                <h3 className="font-display text-2xl leading-tight sm:text-3xl">
                  <Link
                    to={`/offres/${offer.slug}`}
                    className="after:absolute after:inset-0 after:content-[''] focus-visible:outline-none"
                  >
                    {offer.name}
                  </Link>
                </h3>
                <OfferGroupChips offer={offer} />
              </div>
              <div className="px-5 pb-5 sm:px-6 sm:pb-6">
                <span
                  aria-hidden
                  className={buttonClassName(
                    offer.is_available ? 'brand' : 'secondary',
                    'md',
                    'w-full',
                  )}
                >
                  {offer.is_available ? t('offers.compose') : t('offers.unavailableOffer')}
                </span>
              </div>
            </article>
          </li>
        ))}
      </ul>
    </section>
  )
}
