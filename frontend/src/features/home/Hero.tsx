import { Bike, Store, Timer } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router'

import { Money } from '@/components/Price'
import { ProductImage } from '@/components/ProductImage'
import { buttonClassName } from '@/components/ui/buttonClassName'
import { Skeleton } from '@/components/ui/StateMessage'
import { useProducts, useRestaurant } from '@/hooks/useCatalog'
import { useLanguage } from '@/hooks/useLanguage'
import { formatMoney, parseMoney } from '@/lib/money'

import { OpenStatus } from './OpenStatus'

/**
 * The shopfront: the restaurant's own headline on its brand colour, the food
 * photo cut to a crisp round, and the signature dish's price as a sticker.
 * Title, subtitle and photos come from the settings; sensible fallbacks keep a
 * new install tidy.
 */
export function Hero() {
  const { t } = useTranslation()
  const language = useLanguage()
  const { data: restaurant, isPending } = useRestaurant()
  const { data: featured } = useProducts({ featured: true })
  const signature = featured?.find((product) => product.image && product.is_available)

  const title = restaurant?.hero_title || t('home.heroTitle')
  const subtitle = restaurant?.hero_subtitle || t('home.heroText')
  const desktopImage = restaurant?.hero_image ?? signature?.image ?? null
  const mobileImage = restaurant?.hero_image_mobile ?? desktopImage

  const facts: { icon: typeof Bike; text: string }[] = []
  if (restaurant?.delivery_enabled) {
    facts.push({
      icon: Timer,
      text: restaurant.delivery_time_minutes
        ? t('home.deliveryTime', { minutes: restaurant.delivery_time_minutes })
        : t('checkout.delivery'),
    })
    if (restaurant.free_delivery_threshold) {
      facts.push({
        icon: Bike,
        text: t('home.freeDelivery', {
          amount: formatMoney(parseMoney(restaurant.free_delivery_threshold), language),
        }),
      })
    }
  }
  if (restaurant?.pickup_enabled) facts.push({ icon: Store, text: t('checkout.pickup') })

  return (
    <section className="crisp-edge overflow-hidden bg-brand text-on-brand">
      <div className="mx-auto grid w-full max-w-7xl items-center gap-x-8 gap-y-12 px-4 pt-8 sm:px-6 lg:min-h-[42rem] lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)] lg:py-16">
        <div className="motion-safe:animate-hero-text">
          <OpenStatus inverse />
          {isPending ? (
            <Skeleton className="mt-6 h-56 w-full max-w-xl bg-on-brand/15" />
          ) : (
            <h1 className="mt-6 font-display text-[3.6rem] leading-[0.88] text-balance min-[400px]:text-[4rem] sm:text-8xl lg:text-[6.25rem] xl:text-[7.5rem]">
              {title}
            </h1>
          )}
          <p className="mt-6 max-w-lg text-lg opacity-90 sm:text-xl">{subtitle}</p>

          {restaurant && !restaurant.is_accepting_orders && (
            <p className="mt-6 max-w-lg rounded-card bg-on-brand/12 px-4 py-3 font-semibold">
              {t('home.notAcceptingOrders')}
            </p>
          )}

          <div className="mt-8 flex flex-wrap items-center gap-3">
            <Link to="/menu" className={buttonClassName('primary', 'lg')}>
              {t('home.orderNow')}
            </Link>
            <Link
              to={{ pathname: '/', hash: 'offres' }}
              className="inline-flex min-h-14 items-center rounded-full px-6 font-semibold ring-2 ring-on-brand/50 transition-colors ring-inset hover:bg-on-brand/10"
            >
              {t('home.seeOffers')}
            </Link>
          </div>

          {facts.length > 0 && (
            <ul className="mt-8 flex flex-wrap gap-x-6 gap-y-2 text-[0.9375rem]">
              {facts.map(({ icon: Icon, text }) => (
                <li key={text} className="inline-flex items-center gap-2">
                  <Icon aria-hidden className="size-[1.125rem] text-cta" />
                  {text}
                </li>
              ))}
            </ul>
          )}
        </div>

        {/* The dish in a round with the crisp edge, running off the page. */}
        <figure className="relative ms-auto -me-16 -mb-20 aspect-square w-[calc(100%+2rem)] max-w-xl motion-safe:animate-hero-photo lg:-me-28 lg:mb-0 lg:w-[calc(100%+6rem)] lg:max-w-none">
          <div aria-hidden className="crisp-disc absolute inset-0 rotate-[24deg] bg-cta" />
          <picture className="absolute inset-[4%]">
            {mobileImage && mobileImage !== desktopImage && (
              <source media="(max-width: 767px)" srcSet={mobileImage} />
            )}
            <ProductImage
              src={desktopImage}
              alt={signature && !restaurant?.hero_image ? signature.name : ''}
              loading="eager"
              fetchPriority="high"
              className="crisp-disc size-full object-[50%_78%]"
            />
          </picture>
          {signature && (
            <Link
              to={`/menu/${signature.slug}`}
              className="absolute start-0 top-[6%] flex size-28 -rotate-6 flex-col items-center justify-center rounded-full bg-promo text-center text-on-promo transition-transform hover:rotate-0 sm:size-36 lg:start-[2%]"
            >
              <span className="line-clamp-2 max-w-[78%] text-xs leading-tight font-semibold sm:text-sm">
                {signature.name}
              </span>
              <Money
                cents={parseMoney(signature.effective_price)}
                className="font-price mt-0.5 text-3xl leading-none sm:text-4xl"
              />
            </Link>
          )}
        </figure>
      </div>
    </section>
  )
}
