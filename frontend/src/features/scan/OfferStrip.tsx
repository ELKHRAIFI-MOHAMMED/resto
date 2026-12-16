import { Link } from 'react-router'

import { Money } from '@/components/Price'
import { ProductImage } from '@/components/ProductImage'
import { OfferGroupList } from '@/features/offers/OffersSection'
import { cx } from '@/lib/cx'
import { parseMoney } from '@/lib/money'
import type { Offer } from '@/types/catalog'

/** The combos on the scan menu: short enough to leave the first dishes in sight. */
export function OfferStrip({ offers }: { offers: Offer[] }) {
  return (
    <ul className="-mx-4 flex snap-x scroll-px-4 scrollbar-none gap-3 overflow-x-auto overscroll-x-contain px-4 sm:-mx-6 sm:scroll-px-6 sm:px-6">
      {offers.map((offer) => (
        <li key={offer.id} className="w-[19rem] shrink-0 snap-start">
          <article
            className={cx(
              'relative flex h-full items-center gap-4 rounded-card bg-surface p-3',
              !offer.is_available && 'opacity-60',
            )}
          >
            <ProductImage
              src={offer.image}
              alt=""
              width={96}
              height={96}
              className="crisp-disc size-24 shrink-0"
            />
            <div className="min-w-0">
              <h3 className="font-display text-2xl">
                <Link
                  to={`/offres/${offer.slug}`}
                  className="after:absolute after:inset-0 after:rounded-card after:content-[''] focus-visible:outline-none focus-visible:after:outline-3 focus-visible:after:outline-accent"
                >
                  {offer.name}
                </Link>
              </h3>
              <OfferGroupList offer={offer} className="mt-1 text-sm" />
              <Money cents={parseMoney(offer.price)} className="font-price mt-1 block text-xl" />
            </div>
          </article>
        </li>
      ))}
    </ul>
  )
}
