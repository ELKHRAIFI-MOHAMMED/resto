import {
  Bike,
  MapPin,
  MessageCircle,
  Navigation,
  Phone,
  ShoppingBag,
  Store,
  Timer,
} from 'lucide-react'
import type { ReactNode } from 'react'
import { useTranslation } from 'react-i18next'

import { SocialLinks } from '@/components/SocialLinks'
import { buttonClassName } from '@/components/ui/buttonClassName'
import { ErrorState, Skeleton } from '@/components/ui/StateMessage'
import { useDeliveryZones, useOpeningHours, useRestaurant } from '@/hooks/useCatalog'
import { useLanguage } from '@/hooks/useLanguage'
import { cx } from '@/lib/cx'
import { restaurantWeekday, weekdayName, weeklySchedule } from '@/lib/hours'
import { formatMoney, parseMoney } from '@/lib/money'

function Panel({ title, children, id }: { title: string; children: ReactNode; id: string }) {
  return (
    <div className="rounded-panel bg-surface p-6 sm:p-7">
      <h3 id={id} className="font-display text-2xl">
        {title}
      </h3>
      <div className="mt-5">{children}</div>
    </div>
  )
}

function Fact({ icon: Icon, children }: { icon: typeof Bike; children: ReactNode }) {
  return (
    <li className="flex items-start gap-3">
      <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-surface-raised text-accent">
        <Icon aria-hidden className="size-[1.125rem]" />
      </span>
      <span className="pt-1.5">{children}</span>
    </li>
  )
}

/** Practical information: delivery and pickup terms, opening hours, contact. */
export function VisitUs() {
  const { t } = useTranslation()
  const language = useLanguage()
  const restaurant = useRestaurant()
  const hours = useOpeningHours()
  const zones = useDeliveryZones()
  const today = restaurantWeekday()
  const data = restaurant.data
  const money = (value: string) => formatMoney(parseMoney(value), language)

  return (
    <section
      id="infos"
      aria-labelledby="infos-title"
      className="mx-auto w-full max-w-7xl scroll-mt-24 px-4 pt-16 pb-20 sm:px-6"
    >
      <h2 id="infos-title" className="mb-6 font-display text-3xl sm:text-4xl">
        {t('home.infoTitle')}
      </h2>
      <div className="grid gap-4 lg:grid-cols-3 lg:gap-6">
        <Panel id="ordering-title" title={t('home.orderingTitle')}>
          {data ? (
            <ul className="space-y-4">
              {data.delivery_enabled && zones.data && zones.data.length > 0 && (
                <Fact icon={Bike}>{t('home.deliveryZones', { count: zones.data.length })}</Fact>
              )}
              {data.delivery_enabled && data.delivery_time_minutes && (
                <Fact icon={Timer}>
                  {t('home.deliveryTime', { minutes: data.delivery_time_minutes })}
                </Fact>
              )}
              {data.delivery_enabled && data.free_delivery_threshold && (
                <Fact icon={ShoppingBag}>
                  {t('home.freeDelivery', { amount: money(data.free_delivery_threshold) })}
                </Fact>
              )}
              {data.delivery_enabled && parseMoney(data.minimum_order_amount) > 0 && (
                <Fact icon={ShoppingBag}>
                  {t('home.minimumOrder', { amount: money(data.minimum_order_amount) })}
                </Fact>
              )}
              {data.pickup_enabled && <Fact icon={Store}>{t('home.pickup')}</Fact>}
              <Fact icon={MessageCircle}>{t('home.howItWorks')}</Fact>
            </ul>
          ) : (
            <Skeleton className="h-40" />
          )}
        </Panel>

        <Panel id="hours-title" title={t('home.hoursTitle')}>
          {hours.isPending ? (
            <Skeleton className="h-64 w-full" />
          ) : hours.isError ? (
            <ErrorState error={hours.error} onRetry={() => void hours.refetch()} />
          ) : (
            <dl className="divide-y divide-border">
              {weeklySchedule(hours.data).map((day) => (
                <div
                  key={day.weekday}
                  className={cx(
                    'flex justify-between gap-6 py-2.5',
                    day.weekday === today &&
                      '-mx-3 rounded-xl border-transparent bg-surface-raised px-3 font-semibold',
                  )}
                >
                  <dt className="capitalize">
                    {weekdayName(day.weekday, language)}
                    {day.weekday === today && <span className="sr-only"> ({t('home.today')})</span>}
                  </dt>
                  <dd
                    className={cx('text-end tabular-nums', day.weekday !== today && 'text-muted')}
                  >
                    {day.slots.length ? (
                      <span dir="ltr">{day.slots.join(', ')}</span>
                    ) : (
                      t('home.closed')
                    )}
                  </dd>
                </div>
              ))}
            </dl>
          )}
        </Panel>

        <Panel id="contact-title" title={t('home.contactTitle')}>
          {restaurant.isPending ? (
            <Skeleton className="h-40 w-full" />
          ) : restaurant.isError ? (
            <ErrorState error={restaurant.error} onRetry={() => void restaurant.refetch()} />
          ) : (
            <>
              <ul className="space-y-4">
                {data?.address && (
                  <Fact icon={MapPin}>
                    {data.address}
                    {data.city && `, ${data.city}`}
                  </Fact>
                )}
                {data?.phone && (
                  <Fact icon={Phone}>
                    <a href={`tel:${data.phone}`} dir="ltr" className="hover:text-accent">
                      {data.phone}
                    </a>
                  </Fact>
                )}
              </ul>
              <div className="mt-6 flex flex-wrap gap-2">
                {data?.google_maps_url && (
                  <a
                    href={data.google_maps_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={buttonClassName('secondary', 'sm')}
                  >
                    <Navigation aria-hidden className="size-4" />
                    {t('home.directions')}
                  </a>
                )}
                {data?.phone && (
                  <a href={`tel:${data.phone}`} className={buttonClassName('secondary', 'sm')}>
                    <Phone aria-hidden className="size-4" />
                    {t('home.call')}
                  </a>
                )}
                {data?.whatsapp_number && !data.demo_mode && (
                  <a
                    href={`https://wa.me/${data.whatsapp_number}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={buttonClassName('secondary', 'sm')}
                  >
                    <MessageCircle aria-hidden className="size-4" />
                    {t('home.whatsapp')}
                  </a>
                )}
              </div>
              <SocialLinks
                restaurant={data}
                className="-ms-2 mt-4"
                itemClassName="text-muted hover:bg-surface-raised hover:text-foreground"
              />
            </>
          )}
        </Panel>
      </div>
    </section>
  )
}
