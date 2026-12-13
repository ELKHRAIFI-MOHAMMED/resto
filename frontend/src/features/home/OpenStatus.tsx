import { useTranslation } from 'react-i18next'

import { useOpeningHours, useRestaurant } from '@/hooks/useCatalog'
import { cx } from '@/lib/cx'
import { restaurantWeekday, weeklySchedule } from '@/lib/hours'

/** "Open now, today 12:00–15:00, 19:00–23:30", from live API data. */
export function OpenStatus({ inverse = false }: { inverse?: boolean }) {
  const { t } = useTranslation()
  const { data: restaurant } = useRestaurant()
  const { data: hours } = useOpeningHours()
  if (!restaurant || !hours) return <div className="h-8" />

  const today = weeklySchedule(hours)[restaurantWeekday()]
  const open = restaurant.is_open_now

  return (
    <p className="flex flex-wrap items-center gap-x-3 gap-y-1.5 text-sm">
      <span
        className={cx(
          'inline-flex items-center gap-2 rounded-full px-3 py-1 font-semibold',
          open ? 'bg-open text-white' : inverse ? 'bg-on-brand/20' : 'bg-border text-foreground',
        )}
      >
        <span
          aria-hidden
          className={cx('size-1.5 rounded-full bg-current', open && 'motion-safe:animate-pulse')}
        />
        {open ? t('home.openNow') : t('home.closedNow')}
      </span>
      <span className={inverse ? 'opacity-90' : 'text-muted'}>
        {today?.slots.length ? (
          <>
            {t('home.today')} {/* Times stay left-to-right inside Arabic text. */}
            <span dir="ltr">{today.slots.join(', ')}</span>
          </>
        ) : (
          t('home.closedToday')
        )}
      </span>
    </p>
  )
}
