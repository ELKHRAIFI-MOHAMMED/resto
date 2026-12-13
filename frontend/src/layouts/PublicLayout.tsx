import { Clock, MapPin, MessageCircle, Phone } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { Link, NavLink, Outlet, ScrollRestoration } from 'react-router'

import { CartBar } from '@/components/CartBar'
import { CartLink } from '@/components/CartLink'
import { LanguageSwitcher } from '@/components/LanguageSwitcher'
import { Logo } from '@/components/Logo'
import { SocialLinks } from '@/components/SocialLinks'
import { ThemeToggle } from '@/components/ThemeToggle'
import { Toaster } from '@/components/Toaster'
import { useBrand } from '@/hooks/useBrand'
import { useOpeningHours, useRestaurant } from '@/hooks/useCatalog'
import { cx } from '@/lib/cx'
import { restaurantWeekday, weeklySchedule } from '@/lib/hours'
import type { Restaurant } from '@/types/catalog'

function DemoNotice() {
  const { t } = useTranslation()
  return (
    <p className="bg-foreground px-4 py-1.5 text-center text-xs font-medium text-background">
      {t('demo.notice')}
    </p>
  )
}

const navLinkClass = ({ isActive }: { isActive: boolean }) =>
  cx(
    'rounded-full px-4 py-2 text-[0.9375rem] font-semibold transition-colors',
    isActive ? 'bg-surface-raised text-foreground' : 'text-muted hover:text-foreground',
  )

export function PublicLayout() {
  const { t } = useTranslation()
  const { data: restaurant } = useRestaurant()
  useBrand(restaurant)

  return (
    <div className="flex min-h-dvh flex-col">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:start-4 focus:top-4 focus:z-50 focus:rounded-full focus:bg-cta focus:px-4 focus:py-2 focus:text-on-cta"
      >
        {t('nav.skipToContent')}
      </a>

      {restaurant?.demo_mode && <DemoNotice />}
      {restaurant?.announcement && (
        <p className="bg-brand px-4 py-2 text-center text-sm font-semibold text-on-brand">
          {restaurant.announcement}
        </p>
      )}

      <header className="sticky top-0 z-40 border-b border-border bg-surface/95 backdrop-blur-sm">
        <nav
          aria-label={t('nav.mainNavigation')}
          className="mx-auto flex h-16 max-w-7xl items-center gap-2 px-4 sm:gap-4 sm:px-6"
        >
          <Link to="/" className="me-2 flex shrink-0 items-center" aria-label={t('nav.home')}>
            <Logo restaurant={restaurant} fallbackName={t('brand.name')} />
          </Link>
          <div className="hidden items-center gap-1 md:flex">
            <NavLink to="/menu" className={navLinkClass}>
              {t('nav.menu')}
            </NavLink>
            <Link
              to={{ pathname: '/', hash: 'offres' }}
              className={navLinkClass({ isActive: false })}
            >
              {t('nav.offers')}
            </Link>
            <Link
              to={{ pathname: '/', hash: 'infos' }}
              className={navLinkClass({ isActive: false })}
            >
              {t('nav.info')}
            </Link>
          </div>
          <div className="ms-auto flex items-center gap-1 sm:gap-2">
            <LanguageSwitcher />
            <ThemeToggle />
            <CartLink />
          </div>
        </nav>
      </header>

      <main id="main" tabIndex={-1} className="flex flex-1 flex-col outline-none">
        <Outlet />
      </main>

      <Footer restaurant={restaurant} />
      <CartBar />
      <Toaster />
      <ScrollRestoration />
    </div>
  )
}

function Footer({ restaurant }: { restaurant?: Restaurant }) {
  const { t } = useTranslation()
  const { data: hours } = useOpeningHours()
  const year = new Date().getFullYear()
  const name = restaurant?.name ?? t('brand.name')
  const today = hours ? weeklySchedule(hours)[restaurantWeekday()] : undefined
  const itemClass = 'flex items-start gap-3'
  const linkClass = 'underline-offset-4 hover:underline'

  return (
    // Room at the bottom on phones for the sticky cart bar.
    <footer className="mt-auto bg-brand pb-24 text-on-brand md:pb-0">
      <div className="mx-auto grid max-w-7xl gap-10 px-4 py-14 sm:px-6 md:grid-cols-[1.3fr_1fr_1fr]">
        <div>
          <Logo restaurant={restaurant} fallbackName={name} inverse className="text-3xl" />
          {restaurant?.tagline && (
            <p className="mt-4 max-w-sm text-lg font-semibold">{restaurant.tagline}</p>
          )}
          <SocialLinks
            restaurant={restaurant}
            className="-ms-3 mt-6"
            itemClassName="hover:bg-on-brand/15"
          />
        </div>
        <ul className="space-y-4 text-sm">
          {restaurant?.address && (
            <li className={itemClass}>
              <MapPin aria-hidden className="mt-0.5 size-4 shrink-0" />
              <span>
                {restaurant.address}
                {restaurant.city && `, ${restaurant.city}`}
              </span>
            </li>
          )}
          {today && (
            <li className={itemClass}>
              <Clock aria-hidden className="mt-0.5 size-4 shrink-0" />
              <span>
                {today.slots.length ? (
                  <>
                    {t('home.today')} <span dir="ltr">{today.slots.join(', ')}</span>
                  </>
                ) : (
                  t('home.closedToday')
                )}
              </span>
            </li>
          )}
          {restaurant?.phone && (
            <li className={itemClass}>
              <Phone aria-hidden className="mt-0.5 size-4 shrink-0" />
              <a href={`tel:${restaurant.phone}`} className={linkClass} dir="ltr">
                {restaurant.phone}
              </a>
            </li>
          )}
          {restaurant?.whatsapp_number && !restaurant.demo_mode && (
            <li className={itemClass}>
              <MessageCircle aria-hidden className="mt-0.5 size-4 shrink-0" />
              <a
                href={`https://wa.me/${restaurant.whatsapp_number}`}
                target="_blank"
                rel="noopener noreferrer"
                className={linkClass}
              >
                {t('home.whatsapp')}
              </a>
            </li>
          )}
        </ul>
        <ul className="space-y-3 text-sm font-semibold">
          <li>
            <Link to="/menu" className={linkClass}>
              {t('nav.menu')}
            </Link>
          </li>
          <li>
            <Link to={{ pathname: '/', hash: 'offres' }} className={linkClass}>
              {t('nav.offers')}
            </Link>
          </li>
          <li>
            <Link to={{ pathname: '/', hash: 'infos' }} className={linkClass}>
              {t('nav.info')}
            </Link>
          </li>
          <li>
            <Link to="/cart" className={linkClass}>
              {t('cart.title')}
            </Link>
          </li>
        </ul>
      </div>
      <div className="border-t border-on-brand/20">
        <div className="mx-auto flex max-w-7xl flex-col gap-1 px-4 py-5 text-xs opacity-80 sm:flex-row sm:justify-between sm:px-6">
          <p>{t('footer.rights', { year, name })}</p>
          <p>{restaurant?.demo_mode ? t('demo.footer') : t('footer.poweredBy')}</p>
        </div>
      </div>
    </footer>
  )
}
