import { Plus } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router'

import { Money } from '@/components/Price'
import { ProductImage } from '@/components/ProductImage'
import { SectionHeading } from '@/features/home/SectionHeading'
import { useOffers } from '@/hooks/useCatalog'
import { cx } from '@/lib/cx'
import { parseMoney } from '@/lib/money'
import type { Offer } from '@/types/catalog'

/** What the customer composes, e.g. 3 Burgers + 3 Desserts + 3 Drinks. */
export function OfferGroupList({ offer, className }: { offer: Offer; className?: string }) {
  const { t } = useTranslation()
  return (
    <ul className={cx('flex flex-wrap items-center gap-x-2 gap-y-1 font-semibold', className)}>
      {offer.groups.map((group, index) => (
        <li key={group.id} className="flex items-center gap-2">
          <span>{t('offers.groupSummary', { count: group.quantity, group: group.name })}</span>
          {index < offer.groups.length - 1 && (
            <Plus aria-hidden className="size-3.5 opacity-60" strokeWidth={3} />
          )}
        </li>
      ))}
    </ul>
  )
}

/** Current offers (packs to compose); renders nothing when there are none. */
export function OffersSection({ className }: { className?: string }) {
  const { t } = useTranslation()
  const { data: offers } = useOffers()
  if (!offers?.length) return null

  return (
    <section id="offres" aria-labelledby="offers-title" className={cx('scroll-mt-20', className)}>
      <SectionHeading id="offers-title" title={t('offers.title')} intro={t('offers.intro')} />
      <ul className="-mx-4 flex snap-x scroll-px-4 scrollbar-none gap-4 overflow-x-auto px-4 pb-2 sm:mx-0 sm:grid sm:grid-cols-2 sm:gap-6 sm:px-0 lg:grid-cols-3">
        {offers.map((offer) => (
          <li key={offer.id} className="w-[82%] shrink-0 snap-start sm:w-auto">
            <article
              className={cx(
                'group relative flex h-full flex-col overflow-hidden rounded-panel bg-brand text-on-brand',
                !offer.is_available && 'opacity-60',
              )}
            >
              <ProductImage
                src={offer.image}
                alt=""
                sizes="(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 82vw"
                className="aspect-[4/3] w-full transition-transform duration-500 group-hover:scale-[1.02]"
              />
              <span className="crisp-disc absolute end-4 top-4 flex size-24 items-center justify-center bg-cta text-on-cta">
                <Money cents={parseMoney(offer.price)} className="font-price text-[1.4rem]" />
              </span>
              <div className="relative flex flex-1 flex-col gap-3 bg-brand p-5 sm:p-6">
                <h3 className="font-display text-4xl">
                  <Link
                    to={`/offres/${offer.slug}`}
                    className="after:absolute after:inset-0 after:content-[''] focus-visible:outline-none focus-visible:after:rounded-panel focus-visible:after:outline-3 focus-visible:after:-outline-offset-4 focus-visible:after:outline-cta"
                  >
                    {offer.name}
                  </Link>
                </h3>
                <OfferGroupList offer={offer} />
                <span
                  aria-hidden
                  className="mt-auto pt-3 font-semibold text-cta underline decoration-2 underline-offset-[6px]"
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
