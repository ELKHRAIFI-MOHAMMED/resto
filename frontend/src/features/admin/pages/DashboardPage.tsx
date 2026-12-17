import { useQuery } from '@tanstack/react-query'
import { ArrowUpRight } from 'lucide-react'
import { useId, useState, type FormEvent, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router'

import { Money } from '@/components/Price'
import { Button } from '@/components/ui/Button'
import { ErrorState, Skeleton } from '@/components/ui/StateMessage'
import { useLanguage } from '@/hooks/useLanguage'
import type { Language } from '@/i18n/languages'
import { cx } from '@/lib/cx'
import { parseMoney } from '@/lib/money'

import { dashboardApi, ORDER_STATUSES, type Dashboard, type DashboardPeriod } from '../api'
import { niceTicks } from '../chart'
import { TABLE, TD, TH } from '../helpers'
import { PageHeader, Section, StatusBadge } from '../ui'

const PRESETS = [7, 30, 90] as const
const LOCALES: Record<Language, string> = { fr: 'fr-MA', ar: 'ar-MA', en: 'en-GB' }
const IN_PROGRESS = ['confirmed', 'preparing', 'ready', 'out_for_delivery', 'delivered'] as const

type Measure = 'orders' | 'revenue'

function useFormatDate() {
  const language = useLanguage()
  return (date: string, options: Intl.DateTimeFormatOptions) =>
    new Intl.DateTimeFormat(LOCALES[language], {
      ...options,
      timeZone: 'UTC',
      numberingSystem: 'latn',
    }).format(new Date(date))
}

function StatTile({
  label,
  value,
  hint,
  action,
  highlight = false,
}: {
  label: string
  value: ReactNode
  hint?: string
  action?: ReactNode
  highlight?: boolean
}) {
  return (
    <div
      className={cx(
        'flex flex-col rounded-panel p-4 sm:p-5',
        highlight ? 'bg-cta text-on-cta' : 'bg-surface',
      )}
    >
      <p className={cx('text-sm font-semibold', !highlight && 'text-muted')}>{label}</p>
      <p className="mt-2 text-2xl font-bold sm:text-3xl">{value}</p>
      {hint && (
        <p className={cx('mt-1 text-xs sm:text-sm', highlight ? 'opacity-80' : 'text-muted')}>
          {hint}
        </p>
      )}
      {action && <div className="mt-auto pt-3">{action}</div>}
    </div>
  )
}

/** Today at a glance: one headline figure, then what needs attention. */
function TodayRow({ data }: { data: Dashboard }) {
  const { t } = useTranslation()
  const pending = data.orders.by_status.pending ?? 0
  const inProgress = IN_PROGRESS.reduce(
    (sum, status) => sum + (data.orders.by_status[status] ?? 0),
    0,
  )

  return (
    <section aria-labelledby="today-title" className="space-y-3">
      <h2 id="today-title" className="text-lg font-bold">
        {t('admin.dashboard.today')}
      </h2>
      <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
        <div className="col-span-2 flex flex-col justify-between rounded-panel bg-brand p-5 text-on-brand xl:row-span-2">
          <p className="text-sm font-semibold opacity-85">{t('admin.dashboard.todayRevenue')}</p>
          <p className="mt-3 text-5xl font-bold sm:text-6xl">
            <Money cents={parseMoney(data.today.revenue)} />
          </p>
          <dl className="mt-6 grid grid-cols-3 gap-4 border-t border-on-brand/20 pt-4 text-sm">
            <div>
              <dt className="opacity-80">{t('admin.dashboard.todayOrders')}</dt>
              <dd className="mt-1 text-2xl font-bold">{data.today.orders}</dd>
            </div>
            <div>
              <dt className="opacity-80">{t('admin.dashboard.todayConfirmed')}</dt>
              <dd className="mt-1 text-2xl font-bold">{data.today.confirmed}</dd>
            </div>
            <div>
              <dt className="opacity-80">{t('admin.dashboard.todayAov')}</dt>
              <dd className="mt-1 text-2xl font-bold">
                <Money cents={parseMoney(data.today.average_order_value)} />
              </dd>
            </div>
          </dl>
        </div>
        <StatTile
          label={t('admin.dashboard.toConfirm')}
          value={pending}
          hint={pending ? t('admin.dashboard.toConfirmHint') : t('admin.dashboard.allConfirmed')}
          highlight={pending > 0}
          action={
            pending > 0 && (
              <Link
                to="/admin/orders?status=pending"
                className="inline-flex items-center gap-1 text-sm font-bold underline underline-offset-4"
              >
                {t('admin.dashboard.openOrders')}
                <ArrowUpRight aria-hidden className="size-4 rtl:-scale-x-100" />
              </Link>
            )
          }
        />
        <StatTile
          label={t('admin.dashboard.inProgress')}
          value={inProgress}
          hint={t('admin.dashboard.inProgressHint')}
        />
        <StatTile
          label={t('admin.dashboard.completedToday')}
          value={data.today.completed}
          hint={t('admin.dashboard.completedHint')}
        />
        <StatTile
          label={t('admin.dashboard.products')}
          value={data.products.available}
          hint={t('admin.dashboard.productsHint', {
            available: data.products.available,
            total: data.products.total,
          })}
        />
      </div>
    </section>
  )
}

function PeriodPicker({
  period,
  onChange,
}: {
  period: DashboardPeriod
  onChange: (period: DashboardPeriod) => void
}) {
  const { t } = useTranslation()
  const id = useId()
  const custom = 'start' in period
  const [open, setOpen] = useState(custom)
  const [start, setStart] = useState(custom ? period.start : '')
  const [end, setEnd] = useState(custom ? period.end : '')
  const invalid = Boolean(start && end && start > end)

  const apply = (event: FormEvent) => {
    event.preventDefault()
    if (start && end && !invalid) onChange({ start, end })
  }

  const chip = (active: boolean) =>
    cx(
      'min-h-10 rounded-full px-4 text-sm font-semibold transition-colors',
      active ? 'bg-foreground text-background' : 'bg-surface text-muted hover:text-foreground',
    )

  return (
    <div className="flex flex-wrap items-center gap-3">
      <div role="group" aria-label={t('admin.dashboard.period')} className="flex flex-wrap gap-1">
        {PRESETS.map((days) => (
          <button
            key={days}
            type="button"
            aria-pressed={!open && 'days' in period && period.days === days}
            onClick={() => {
              setOpen(false)
              onChange({ days })
            }}
            className={chip(!open && 'days' in period && period.days === days)}
          >
            {t('admin.dashboard.days', { count: days })}
          </button>
        ))}
        <button
          type="button"
          aria-pressed={open}
          aria-expanded={open}
          aria-controls={`${id}-range`}
          onClick={() => setOpen(true)}
          className={chip(open)}
        >
          {t('admin.dashboard.custom')}
        </button>
      </div>
      {open && (
        <form id={`${id}-range`} onSubmit={apply} className="flex flex-wrap items-end gap-2">
          <label className="text-sm">
            <span className="mb-1 block text-muted">{t('admin.dashboard.from')}</span>
            <input
              type="date"
              required
              value={start}
              onChange={(event) => setStart(event.target.value)}
              className="min-h-10 rounded-xl border border-border bg-surface px-3"
            />
          </label>
          <label className="text-sm">
            <span className="mb-1 block text-muted">{t('admin.dashboard.to')}</span>
            <input
              type="date"
              required
              value={end}
              min={start || undefined}
              onChange={(event) => setEnd(event.target.value)}
              aria-invalid={invalid}
              aria-describedby={invalid ? `${id}-error` : undefined}
              className="min-h-10 rounded-xl border border-border bg-surface px-3"
            />
          </label>
          <Button type="submit" size="sm" variant="brand" disabled={!start || !end || invalid}>
            {t('admin.dashboard.apply')}
          </Button>
          {invalid && (
            <p id={`${id}-error`} role="alert" className="w-full text-sm text-danger">
              {t('admin.dashboard.rangeError')}
            </p>
          )}
        </form>
      )}
    </div>
  )
}

/** One series per view (orders or sales), one axis; hover shows the day, the table has it all. */
function SalesChart({ days, measure }: { days: Dashboard['orders_by_date']; measure: Measure }) {
  const { t } = useTranslation()
  const language = useLanguage()
  const format = useFormatDate()
  const valueOf = (day: Dashboard['orders_by_date'][number]) =>
    measure === 'orders' ? day.orders : parseMoney(day.revenue) / 100
  const ticks = niceTicks(Math.max(...days.map(valueOf)), { integer: measure === 'orders' })
  const top = ticks.at(-1) ?? 1
  const number = new Intl.NumberFormat(LOCALES[language], {
    notation: top >= 10_000 ? 'compact' : 'standard',
    numberingSystem: 'latn',
  })
  const first = days[0]?.date ?? ''
  const last = days.at(-1)?.date ?? ''
  const labelEvery = Math.ceil(days.length / 7)
  const range = {
    from: format(first, { day: 'numeric', month: 'long' }),
    to: format(last, { day: 'numeric', month: 'long' }),
  }

  return (
    <figure>
      <div className="flex gap-2" dir="ltr">
        <div
          aria-hidden
          className="relative h-56 w-10 shrink-0 text-end text-[0.6875rem] text-muted tabular-nums"
        >
          {ticks.map((tick) => (
            <span
              key={tick}
              className="absolute end-0 translate-y-1/2"
              style={{ bottom: `${(tick / top) * 100}%` }}
            >
              {number.format(tick)}
            </span>
          ))}
        </div>
        <div className="relative min-w-0 flex-1">
          <div className="relative h-56">
            {/* Hairline gridlines, recessive, aligned with the ticks */}
            {ticks.map((tick) => (
              <div
                key={tick}
                aria-hidden
                className="absolute inset-x-0 h-px bg-border"
                style={{ bottom: `${(tick / top) * 100}%` }}
              />
            ))}
            <div
              role="img"
              aria-label={t(
                measure === 'orders'
                  ? 'admin.dashboard.chartLabel'
                  : 'admin.dashboard.revenueChartLabel',
                range,
              )}
              className="relative flex h-56 items-end gap-[2px]"
            >
              {days.map((day) => (
                <div
                  key={day.date}
                  className="group relative flex h-full flex-1 items-end justify-center"
                >
                  <div
                    className="w-full max-w-6 rounded-t-[4px] bg-chart-1 transition-opacity group-hover:opacity-75"
                    style={{
                      height: `${(valueOf(day) / top) * 100}%`,
                      minHeight: valueOf(day) ? 2 : 0,
                    }}
                  />
                  <span className="pointer-events-none absolute bottom-full left-1/2 z-10 mb-2 hidden -translate-x-1/2 rounded-xl bg-foreground px-3 py-2 text-xs whitespace-nowrap text-background shadow-float group-hover:block">
                    <span className="block font-semibold">
                      {format(day.date, { weekday: 'short', day: 'numeric', month: 'short' })}
                    </span>
                    {t('admin.dashboard.ordersCount', { count: day.orders })}
                    {' / '}
                    <Money cents={parseMoney(day.revenue)} />
                  </span>
                </div>
              ))}
            </div>
          </div>
          <div className="mt-2 flex gap-[2px] text-[0.6875rem] text-muted" aria-hidden>
            {days.map((day, index) => (
              <span key={day.date} className="flex-1 text-center whitespace-nowrap">
                {index % labelEvery === 0
                  ? format(day.date, { day: 'numeric', month: 'numeric' })
                  : ''}
              </span>
            ))}
          </div>
        </div>
      </div>
      <details className="mt-4 text-sm">
        <summary className="cursor-pointer text-muted">{t('admin.dashboard.tableView')}</summary>
        <div className="mt-3 max-h-72 overflow-y-auto">
          <table className={TABLE}>
            <thead>
              <tr>
                <th className={TH}>{t('admin.dashboard.date')}</th>
                <th className={TH}>{t('admin.dashboard.orders')}</th>
                <th className={TH}>{t('admin.dashboard.confirmed')}</th>
                <th className={TH}>{t('admin.dashboard.revenueCol')}</th>
              </tr>
            </thead>
            <tbody>
              {days.map((day) => (
                <tr key={day.date}>
                  <td className={TD}>{format(day.date, { day: 'numeric', month: 'long' })}</td>
                  <td className={cx(TD, 'tabular-nums')}>{day.orders}</td>
                  <td className={cx(TD, 'tabular-nums')}>{day.confirmed}</td>
                  <td className={cx(TD, 'tabular-nums')}>
                    <Money cents={parseMoney(day.revenue)} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>
    </figure>
  )
}

/** Delivery vs pickup: one whole split in two, shares printed inside, named in the legend. */
function OrderTypeSplit({ types }: { types: Dashboard['order_types'] }) {
  const { t } = useTranslation()
  const total = types.delivery.orders + types.pickup.orders
  if (!total) return <p className="text-sm text-muted">{t('admin.dashboard.noOrders')}</p>
  const delivery = Math.round((types.delivery.orders / total) * 100)
  const parts = [
    { key: 'delivery', share: delivery, swatch: 'bg-chart-1', text: 'text-white' },
    { key: 'pickup', share: 100 - delivery, swatch: 'bg-chart-2', text: 'text-[#1a1016]' },
  ] as const

  return (
    <div>
      <div
        role="img"
        aria-label={t('admin.dashboard.orderTypesLabel', {
          delivery,
          pickup: 100 - delivery,
        })}
        className="flex h-7 gap-[2px]"
        dir="ltr"
      >
        {parts
          .filter((part) => part.share > 0)
          .map((part) => (
            <div
              key={part.key}
              className={cx(
                'flex items-center rounded-[4px] px-2 text-xs font-bold',
                part.swatch,
                part.text,
              )}
              style={{ width: `${part.share}%` }}
            >
              {part.share >= 12 && `${part.share} %`}
            </div>
          ))}
      </div>
      <ul className="mt-5 grid gap-3 sm:grid-cols-2">
        {parts.map((part) => (
          <li key={part.key} className="flex items-start gap-3">
            <span aria-hidden className={cx('mt-1.5 size-3 shrink-0 rounded-[3px]', part.swatch)} />
            <span>
              <span className="block font-semibold">{t(`admin.dashboard.${part.key}`)}</span>
              <span className="block text-sm text-muted">
                {t('admin.dashboard.ordersCount', { count: types[part.key].orders })}
                {', '}
                <Money cents={parseMoney(types[part.key].revenue)} />
              </span>
            </span>
          </li>
        ))}
      </ul>
    </div>
  )
}

/** Best sellers as bars: one hue, the quantity at the tip. */
function PopularProducts({ products }: { products: Dashboard['popular_products'] }) {
  const { t } = useTranslation()
  if (!products.length) return <p className="text-sm text-muted">{t('admin.dashboard.noOrders')}</p>
  const max = Math.max(...products.map((product) => product.quantity))
  return (
    <ol className="space-y-4">
      {products.map((product) => (
        <li key={product.product_id}>
          <div className="mb-1.5 flex items-baseline justify-between gap-3 text-sm">
            <Link
              to={`/admin/products/${product.product_id}`}
              className="truncate font-semibold hover:text-accent"
            >
              {product.name}
            </Link>
            <span className="shrink-0 text-muted">
              <Money cents={parseMoney(product.revenue)} />
            </span>
          </div>
          {/* The bar takes its share of the row minus room for the number at its tip. */}
          <div className="flex items-center gap-2">
            <div
              className="h-3 rounded-e-[4px] bg-chart-1"
              style={{ width: `calc((100% - 3rem) * ${product.quantity / max})` }}
            />
            <span className="text-sm font-bold tabular-nums">{product.quantity}</span>
          </div>
        </li>
      ))}
    </ol>
  )
}

export function DashboardPage() {
  const { t } = useTranslation()
  const format = useFormatDate()
  const [period, setPeriod] = useState<DashboardPeriod>({ days: 30 })
  const [measure, setMeasure] = useState<Measure>('orders')
  const { data, isPending, isError, error, refetch } = useQuery({
    queryKey: ['admin', 'dashboard', period],
    queryFn: () => dashboardApi.get(period),
    refetchInterval: 60_000,
    placeholderData: (previous) => previous,
  })

  return (
    <>
      <PageHeader title={t('admin.dashboard.title')} />
      {isPending ? (
        <div className="grid gap-3 md:grid-cols-4">
          <Skeleton className="h-56 rounded-panel md:col-span-2" />
          {Array.from({ length: 2 }, (_, index) => (
            <Skeleton key={index} className="h-56 rounded-panel" />
          ))}
        </div>
      ) : isError ? (
        <ErrorState error={error} onRetry={() => void refetch()} />
      ) : (
        <div className="space-y-10">
          <TodayRow data={data} />

          <section aria-labelledby="period-title" className="space-y-4">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div>
                <h2 id="period-title" className="text-lg font-bold">
                  {t('admin.dashboard.periodTitle')}
                </h2>
                <p className="text-sm text-muted">
                  {t('admin.dashboard.rangeLabel', {
                    from: format(data.period.start, { day: 'numeric', month: 'long' }),
                    to: format(data.period.end, { day: 'numeric', month: 'long', year: 'numeric' }),
                  })}
                </p>
              </div>
              <PeriodPicker period={period} onChange={setPeriod} />
            </div>

            <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
              <StatTile
                label={t('admin.dashboard.initiated')}
                value={data.period.orders}
                hint={t('admin.dashboard.initiatedHint')}
              />
              <StatTile
                label={t('admin.dashboard.periodRevenue')}
                value={<Money cents={parseMoney(data.period.revenue)} />}
                hint={t('admin.dashboard.revenueHint')}
              />
              <StatTile
                label={t('admin.dashboard.aov')}
                value={<Money cents={parseMoney(data.period.average_order_value)} />}
                hint={t('admin.dashboard.aovHint')}
              />
              <StatTile
                label={t('admin.dashboard.cancelled')}
                value={data.period.cancelled}
                hint={t('admin.dashboard.cancelledHint', {
                  count: data.period.cancelled,
                  total: data.period.orders,
                })}
              />
            </div>

            <Section
              title={t('admin.dashboard.sales')}
              aside={
                <div
                  role="group"
                  aria-label={t('admin.dashboard.measure')}
                  className="flex rounded-full bg-surface-raised p-1"
                >
                  {(['orders', 'revenue'] as const).map((value) => (
                    <button
                      key={value}
                      type="button"
                      aria-pressed={measure === value}
                      onClick={() => setMeasure(value)}
                      className={cx(
                        'min-h-8 rounded-full px-3 text-sm font-semibold',
                        measure === value ? 'bg-surface shadow-sm' : 'text-muted',
                      )}
                    >
                      {t(
                        value === 'orders'
                          ? 'admin.dashboard.measureOrders'
                          : 'admin.dashboard.measureRevenue',
                      )}
                    </button>
                  ))}
                </div>
              }
            >
              {data.orders_by_date.some((day) => day.orders > 0) ? (
                <SalesChart days={data.orders_by_date} measure={measure} />
              ) : (
                <p className="text-sm text-muted">{t('admin.dashboard.noOrders')}</p>
              )}
            </Section>

            <div className="grid gap-4 lg:grid-cols-2">
              <Section title={t('admin.dashboard.popular')}>
                <PopularProducts products={data.popular_products} />
              </Section>
              <div className="space-y-4">
                <Section title={t('admin.dashboard.orderTypes')}>
                  <OrderTypeSplit types={data.order_types} />
                </Section>
                <Section title={t('admin.dashboard.byStatus')}>
                  <ul className="grid gap-x-6 sm:grid-cols-2">
                    {ORDER_STATUSES.map((status) => (
                      <li
                        key={status}
                        className="flex items-center justify-between border-b border-border py-2"
                      >
                        <Link to={`/admin/orders?status=${status}`} className="hover:opacity-80">
                          <StatusBadge status={status} />
                        </Link>
                        <span className="font-semibold tabular-nums">
                          {data.orders.by_status[status] ?? 0}
                        </span>
                      </li>
                    ))}
                  </ul>
                </Section>
              </div>
            </div>
          </section>
        </div>
      )}
    </>
  )
}
