import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { Bike, ChevronRight, SlidersHorizontal, Store, X } from 'lucide-react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link, useSearchParams } from 'react-router'

import { Money } from '@/components/Price'
import { TextField } from '@/components/ui/Field'
import { ErrorState, Skeleton } from '@/components/ui/StateMessage'
import { useDebouncedValue } from '@/hooks/useDebouncedValue'
import { useLanguage } from '@/hooks/useLanguage'
import { cx } from '@/lib/cx'
import { parseMoney } from '@/lib/money'

import { ordersApi, type AdminOrderSummary, type OrderStatus } from '../api'
import { formatDateTime } from '../format'
import { TABLE, TD, TH } from '../helpers'
import { PageHeader, Pagination, StatusBadge } from '../ui'

const PAGE_SIZE = 25
const SELECT =
  'min-h-12 w-full rounded-xl border border-border bg-surface px-3 text-sm text-foreground focus:border-accent focus:outline-none'

/** The stages the team works through; each is a set of statuses. */
const TABS: {
  key: 'tabAll' | 'tabToConfirm' | 'tabActive' | 'tabDone' | 'tabCancelled'
  statuses: OrderStatus[]
}[] = [
  { key: 'tabAll', statuses: [] },
  { key: 'tabToConfirm', statuses: ['pending'] },
  { key: 'tabActive', statuses: ['confirmed', 'preparing', 'ready', 'out_for_delivery'] },
  { key: 'tabDone', statuses: ['completed'] },
  { key: 'tabCancelled', statuses: ['cancelled'] },
]

const sameSet = (a: string[], b: string[]) =>
  a.length === b.length && a.every((value) => b.includes(value))

function TypeIcon({ type }: { type: AdminOrderSummary['order_type'] }) {
  const Icon = type === 'delivery' ? Bike : Store
  return <Icon aria-hidden className="size-4 shrink-0 text-muted" />
}

export function OrdersPage() {
  const { t } = useTranslation()
  const language = useLanguage()
  const [params, setParams] = useSearchParams()
  const [search, setSearch] = useState(params.get('search') ?? '')
  const debouncedSearch = useDebouncedValue(search.trim(), 300)
  const page = Number(params.get('page') ?? 1)
  const statuses = params.getAll('status')
  const filters = {
    status: statuses,
    order_type: params.get('order_type') ?? '',
    unassigned: params.get('unassigned') ?? '',
    date_from: params.get('date_from') ?? '',
    date_to: params.get('date_to') ?? '',
  }
  const [showFilters, setShowFilters] = useState(false)
  const activeFilters = [
    filters.order_type,
    filters.unassigned,
    filters.date_from,
    filters.date_to,
  ].filter(Boolean).length
  const currentTab = TABS.find((tab) => sameSet(tab.statuses, statuses))

  const update = (change: (next: URLSearchParams) => void) =>
    setParams((current) => {
      const next = new URLSearchParams(current)
      change(next)
      return next
    })
  const setFilter = (key: string, value: string) =>
    update((next) => {
      if (value) next.set(key, value)
      else next.delete(key)
      if (key !== 'page') next.delete('page')
    })
  const setStatuses = (values: string[]) =>
    update((next) => {
      next.delete('status')
      values.forEach((value) => next.append('status', value))
      next.delete('page')
    })

  const { data, isPending, isError, error, refetch } = useQuery({
    queryKey: ['admin', 'orders', { ...filters, search: debouncedSearch, page }],
    queryFn: () =>
      ordersApi.list({ ...filters, search: debouncedSearch, page, page_size: PAGE_SIZE }),
    placeholderData: keepPreviousData,
    refetchInterval: 30_000, // new WhatsApp orders show up without reloading
  })

  const courierCell = (order: AdminOrderSummary) =>
    order.order_type === 'pickup' ? (
      <span className="text-muted">-</span>
    ) : (
      (order.courier_name ?? (
        <span className="font-semibold text-promo">{t('admin.orders.unassigned')}</span>
      ))
    )

  return (
    <>
      <PageHeader title={t('admin.orders.title')} intro={t('admin.orders.autoRefresh')} />

      <div
        role="group"
        aria-label={t('admin.orders.tabs')}
        className="-mx-4 mb-4 flex scrollbar-none gap-2 overflow-x-auto px-4 sm:mx-0 sm:flex-wrap sm:px-0"
      >
        {TABS.map((tab) => {
          const active = currentTab === tab
          return (
            <button
              key={tab.key}
              type="button"
              aria-pressed={active}
              onClick={() => setStatuses(tab.statuses)}
              className={cx(
                'min-h-10 shrink-0 rounded-full px-4 text-sm font-semibold transition-colors',
                active ? 'bg-brand text-on-brand' : 'bg-surface text-muted hover:text-foreground',
              )}
            >
              {t(`admin.orders.${tab.key}`)}
            </button>
          )
        })}
        {!currentTab && (
          <span className="inline-flex min-h-10 shrink-0 items-center gap-1 rounded-full bg-brand ps-4 pe-1 text-sm font-semibold text-on-brand">
            {t('admin.orders.statusFilter', {
              statuses: statuses
                .map((status) => t(`admin.status.${status as OrderStatus}`))
                .join(', '),
            })}
            <button
              type="button"
              onClick={() => setStatuses([])}
              aria-label={t('admin.orders.clearStatus')}
              className="flex size-8 items-center justify-center rounded-full hover:bg-on-brand/15"
            >
              <X aria-hidden className="size-4" />
            </button>
          </span>
        )}
      </div>

      <div className="mb-6 grid gap-3 rounded-panel bg-surface p-4 md:grid-cols-[minmax(0,2fr)_repeat(3,minmax(0,1fr))]">
        <TextField
          label={t('admin.common.search')}
          type="search"
          placeholder={t('admin.orders.searchPlaceholder')}
          value={search}
          onChange={(event) => setSearch(event.target.value)}
        />
        <button
          type="button"
          aria-expanded={showFilters}
          aria-controls="order-filters"
          onClick={() => setShowFilters((value) => !value)}
          className="flex min-h-10 items-center gap-2 justify-self-start text-sm font-semibold text-accent md:hidden"
        >
          <SlidersHorizontal aria-hidden className="size-4" />
          {t('admin.orders.moreFilters')}
          {activeFilters > 0 && (
            <span className="rounded-full bg-brand px-2 text-xs text-on-brand">
              {activeFilters}
            </span>
          )}
        </button>
        <div
          id="order-filters"
          className={cx('gap-3 md:contents', showFilters ? 'grid' : 'hidden')}
        >
          <label className="text-sm">
            <span className="mb-2 block font-medium">{t('admin.orders.type')}</span>
            <select
              className={SELECT}
              value={filters.order_type}
              onChange={(event) => setFilter('order_type', event.target.value)}
            >
              <option value="">{t('admin.common.all')}</option>
              <option value="delivery">{t('admin.orders.delivery')}</option>
              <option value="pickup">{t('admin.orders.pickup')}</option>
            </select>
          </label>
          <TextField
            label={t('admin.orders.from')}
            type="date"
            value={filters.date_from}
            onChange={(event) => setFilter('date_from', event.target.value)}
          />
          <TextField
            label={t('admin.orders.to')}
            type="date"
            value={filters.date_to}
            onChange={(event) => setFilter('date_to', event.target.value)}
          />
          <label className="flex w-fit cursor-pointer items-center gap-3 text-sm font-medium md:col-span-4">
            <input
              type="checkbox"
              checked={filters.unassigned === 'true'}
              onChange={(event) => setFilter('unassigned', event.target.checked ? 'true' : '')}
              className="size-5 accent-[var(--color-brand)]"
            />
            {t('admin.orders.unassignedFilter')}
          </label>
        </div>
      </div>

      {isPending ? (
        <Skeleton className="h-64 rounded-panel" />
      ) : isError ? (
        <ErrorState error={error} onRetry={() => void refetch()} />
      ) : (
        <>
          <p className="mb-3 text-sm font-semibold text-muted">
            {t('admin.orders.count', { count: data.count })}
          </p>

          {/* Phones: one card per order */}
          <ul className="space-y-2 md:hidden">
            {data.results.map((order) => (
              <li key={order.id}>
                <Link
                  to={`/admin/orders/${order.id}`}
                  className={cx(
                    'flex items-center gap-3 rounded-card bg-surface p-4',
                    order.status === 'pending' && 'ring-2 ring-cta',
                  )}
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-3">
                      <span className="font-bold" dir="ltr">
                        {order.reference}
                      </span>
                      <StatusBadge status={order.status} />
                    </div>
                    <p className="mt-1 truncate text-sm">
                      <bdi>{order.customer_name}</bdi>
                      <span className="text-muted">
                        {' · '}
                        {formatDateTime(order.created_at, language)}
                      </span>
                    </p>
                    <div className="mt-2 flex items-center justify-between gap-3 text-sm">
                      <span className="flex min-w-0 items-center gap-1.5 text-muted">
                        <TypeIcon type={order.order_type} />
                        <span className="truncate">
                          {order.delivery_zone_name || t(`admin.orders.${order.order_type}`)}
                        </span>
                      </span>
                      <Money cents={parseMoney(order.total)} className="font-bold" />
                    </div>
                  </div>
                  <ChevronRight
                    aria-hidden
                    className="size-5 shrink-0 text-muted rtl:-scale-x-100"
                  />
                </Link>
              </li>
            ))}
            {data.results.length === 0 && (
              <li className="rounded-card bg-surface p-6 text-center text-muted">
                {t('admin.common.empty')}
              </li>
            )}
          </ul>

          {/* Larger screens: a table */}
          <div className="hidden overflow-x-auto rounded-panel bg-surface md:block">
            <table className={TABLE}>
              <thead>
                <tr>
                  <th className={TH}>{t('admin.orders.reference')}</th>
                  <th className={TH}>{t('admin.orders.date')}</th>
                  <th className={TH}>{t('admin.orders.customer')}</th>
                  <th className={TH}>{t('admin.orders.type')}</th>
                  <th className={TH}>{t('admin.orders.total')}</th>
                  <th className={TH}>{t('admin.orders.courier')}</th>
                  <th className={TH}>{t('admin.orders.status')}</th>
                </tr>
              </thead>
              <tbody>
                {data.results.map((order) => (
                  <tr
                    key={order.id}
                    className={cx(
                      'hover:bg-surface-raised/60',
                      order.status === 'pending' && 'bg-cta/10',
                    )}
                  >
                    <td className={TD}>
                      <Link
                        to={`/admin/orders/${order.id}`}
                        className="font-bold text-accent hover:underline"
                        dir="ltr"
                      >
                        {order.reference}
                      </Link>
                      <span className="block text-xs text-muted">
                        {t('admin.orders.itemCount', { count: order.item_count })}
                      </span>
                    </td>
                    <td className={cx(TD, 'whitespace-nowrap tabular-nums')}>
                      {formatDateTime(order.created_at, language)}
                    </td>
                    <td className={TD}>
                      <bdi>{order.customer_name}</bdi>
                      <span className="block text-xs text-muted" dir="ltr">
                        {order.customer_phone}
                      </span>
                    </td>
                    <td className={TD}>
                      <span className="flex items-center gap-1.5">
                        <TypeIcon type={order.order_type} />
                        {t(`admin.orders.${order.order_type}`)}
                      </span>
                      {order.delivery_zone_name && (
                        <span className="block ps-5.5 text-xs text-muted">
                          {order.delivery_zone_name}
                        </span>
                      )}
                    </td>
                    <td className={cx(TD, 'font-semibold whitespace-nowrap')}>
                      <Money cents={parseMoney(order.total)} />
                    </td>
                    <td className={TD}>{courierCell(order)}</td>
                    <td className={TD}>
                      <StatusBadge status={order.status} />
                    </td>
                  </tr>
                ))}
                {data.results.length === 0 && (
                  <tr>
                    <td colSpan={7} className={cx(TD, 'text-center text-muted')}>
                      {t('admin.common.empty')}
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
          <Pagination
            page={page}
            count={data.count}
            pageSize={PAGE_SIZE}
            onPage={(next) => setFilter('page', String(next))}
          />
        </>
      )}
    </>
  )
}
