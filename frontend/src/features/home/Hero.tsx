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
 * photo, and the signature dish's price as a sticker. Title, subtitle and
 * photos come from the settings; sensible fallbacks keep a new install tidy.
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
    <section className="relative overflow-hidden bg-brand text-on-brand">
      <div className="mx-auto grid w-full max-w-7xl items-center gap-10 px-4 pt-8 pb-12 sm:px-6 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)] lg:gap-14 lg:py-16">
        <div className="motion-safe:animate-hero-text">
          <OpenStatus inverse />
          {isPending ? (
            <Skeleton className="mt-6 h-40 w-full max-w-xl bg-on-brand/15" />
          ) : (
            <h1 className="mt-6 font-display text-[2.6rem] leading-[0.95] text-balance min-[400px]:text-5xl sm:text-6xl xl:text-7xl">
              {title}
            </h1>
          )}
          <p className="mt-5 max-w-xl text-lg opacity-90 sm:text-xl">{subtitle}</p>

          {facts.length > 0 && (
            <ul className="mt-6 flex flex-wrap gap-2">
              {facts.map(({ icon: Icon, text }) => (
                <li
                  key={text}
                  className="inline-flex items-center gap-2 rounded-full bg-on-brand/12 px-3 py-1.5 text-sm font-medium"
                >
                  <Icon aria-hidden className="size-4" />
                  {text}
                </li>
              ))}
            </ul>
          )}

          {restaurant && !restaurant.is_accepting_orders && (
            <p className="mt-6 rounded-xl bg-on-brand/12 px-4 py-3 font-semibold">
              {t('home.notAcceptingOrders')}
            </p>
          )}

          <div className="mt-8 flex flex-wrap items-center gap-3">
            <Link to="/menu" className={buttonClassName('primary', 'lg')}>
              {t('home.orderNow')}
            </Link>
            <Link
              to={{ pathname: '/', hash: 'offres' }}
              className="inline-flex min-h-14 items-center rounded-full px-6 font-semibold ring-1 ring-on-brand/40 transition-colors ring-inset hover:bg-on-brand/10"
            >
              {t('home.seeOffers')}
            </Link>
          </div>
        </div>

        <figure className="relative mx-auto w-full max-w-md motion-safe:animate-hero-photo lg:max-w-none">
          <picture>
            {mobileImage && mobileImage !== desktopImage && (
              <source media="(max-width: 767px)" srcSet={mobileImage} />
            )}
            <ProductImage
              src={desktopImage}
              alt={signature && !restaurant?.hero_image ? signature.name : ''}
              loading="eager"
              fetchPriority="high"
              className="aspect-[5/4] w-full rounded-panel lg:aspect-[4/5]"
            />
          </picture>
          {signature && (
            <Link
              to={`/menu/${signature.slug}`}
              className="absolute start-4 -bottom-4 flex size-28 rotate-[-8deg] flex-col items-center justify-center rounded-full bg-cta text-center text-on-cta shadow-float transition-transform hover:rotate-0 sm:size-32 lg:-start-6 lg:bottom-10"
            >
              <span className="line-clamp-2 max-w-[80%] text-xs leading-tight font-bold">
                {signature.name}
              </span>
              <Money
                cents={parseMoney(signature.effective_price)}
                className="font-price mt-1 text-2xl leading-none sm:text-3xl"
              />
            </Link>
          )}
        </figure>
      </div>
    </section>
  )
}
