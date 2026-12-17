import { useQuery } from '@tanstack/react-query'
import { SlidersHorizontal, X } from 'lucide-react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useSearchParams } from 'react-router'

import { TextField } from '@/components/ui/Field'
import { EmptyState, ErrorState, Skeleton } from '@/components/ui/StateMessage'
import { useDebouncedValue } from '@/hooks/useDebouncedValue'
import { useNow } from '@/hooks/useNow'
import { cx } from '@/lib/cx'

import { ordersApi, type AdminOrderSummary, type OrderStatus } from '../api'
import { OrderHistory } from '../OrderHistory'
import { OrderTicket } from '../OrderTicket'
import { STATUS_STYLE } from '../status'
import { PageHeader, Pagination } from '../ui'

const PAGE_SIZE = 25
const REFRESH_MS = 30_000 // new WhatsApp orders show up without reloading
const SELECT =
  'min-h-12 w-full rounded-xl border border-border bg-surface px-3 text-sm text-foreground focus:border-accent focus:outline-none'
const TICKETS = 'grid gap-4 grid-cols-[repeat(auto-fill,minmax(min(100%,19rem),1fr))]'

const TO_CONFIRM: OrderStatus[] = ['pending']
const ACTIVE: OrderStatus[] = ['confirmed', 'preparing', 'ready', 'out_for_delivery']
/** Delivered by the courier: the restaurant checks and closes them. */
const TO_CLOSE: OrderStatus[] = ['delivered']
const OPEN = [...TO_CONFIRM, ...ACTIVE, ...TO_CLOSE]

/** The stages the team works through, the first being the default. `todo` ones are counted. */
const TABS: {
  key: 'tabAll' | 'tabToConfirm' | 'tabActive' | 'tabToClose' | 'tabDone' | 'tabCancelled'
  statuses: OrderStatus[]
  todo?: boolean
}[] = [
  { key: 'tabToConfirm', statuses: TO_CONFIRM, todo: true },
  { key: 'tabActive', statuses: ACTIVE, todo: true },
  { key: 'tabToClose', statuses: TO_CLOSE, todo: true },
  { key: 'tabDone', statuses: ['completed'] },
  { key: 'tabCancelled', statuses: ['cancelled'] },
  { key: 'tabAll', statuses: [] },
]

const sameSet = (a: string[], b: string[]) =>
  a.length === b.length && a.every((value) => b.includes(value))

export function OrdersPage() {
  const { t } = useTranslation()
  const now = useNow()
  const [params, setParams] = useSearchParams()
  const [search, setSearch] = useState(params.get('search') ?? '')
  const debouncedSearch = useDebouncedValue(search.trim(), 300)
  const page = Number(params.get('page') ?? 1)

  // A search looks everywhere: the customer on the phone does not know the stage.
  const searching = debouncedSearch !== ''
  const chosen = params.getAll('status') as OrderStatus[]
  const statuses =
    searching || params.get('view') === 'all' ? [] : chosen.length ? chosen : TO_CONFIRM
  // One stage of the orders in progress, picked with the coloured chips.
  const stage = statuses.length === 1 ? ACTIVE.find((status) => status === statuses[0]) : undefined
  const currentTab = TABS.find((tab) =>
    stage ? tab.key === 'tabActive' : sameSet(tab.statuses, statuses),
  )

  const filters = {
    status: statuses,
    order_type: params.get('order_type') ?? '',
    unassigned: params.get('unassigned') ?? '',
    date_from: params.get('date_from') ?? '',
    date_to: params.get('date_to') ?? '',
    // Work to do: whoever has waited longest comes first. History: latest first.
    ordering: currentTab?.todo ? 'created_at' : '-created_at',
  }
  const activeFilters = [
    filters.order_type,
    filters.unassigned,
    filters.date_from,
    filters.date_to,
  ].filter(Boolean).length
  const [showFilters, setShowFilters] = useState(activeFilters > 0)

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
  const setActiveStatuses = (values: OrderStatus[]) =>
    update((next) => {
      next.delete('status')
      next.delete('page')
      values.forEach((value) => next.append('status', value))
    })
  const openTab = (tab: (typeof TABS)[number]) => {
    setSearch('')
    void refetchCounts() // in step with the list about to load
    update((next) => {
      for (const key of ['status', 'view', 'search', 'page']) next.delete(key)
      if (tab.key === 'tabAll') next.set('view', 'all')
      else if (tab.key !== 'tabToConfirm')
        tab.statuses.forEach((status) => next.append('status', status))
    })
  }

  const query = { ...filters, search: debouncedSearch, page }
  const { data, isPending, isError, error, refetch } = useQuery({
    queryKey: ['admin', 'orders', query],
    queryFn: () => ordersApi.list({ ...query, page_size: PAGE_SIZE }),
    // Keep the list while typing or paging, but never show one stage's orders under another.
    placeholderData: (previous, previousQuery) => {
      const before = previousQuery?.queryKey[2] as typeof query | undefined
      return before && sameSet(before.status, statuses) ? previous : undefined
    },
    refetchInterval: REFRESH_MS,
  })
  const { data: counts, refetch: refetchCounts } = useQuery({
    queryKey: ['admin', 'order-counts'],
    queryFn: ordersApi.counts,
    refetchInterval: REFRESH_MS,
  })

  const empty =
    activeFilters || searching
      ? { title: t('admin.orders.emptyList') }
      : currentTab?.key === 'tabToConfirm'
        ? { title: t('admin.orders.emptyToConfirm'), hint: t('admin.orders.emptyToConfirmHint') }
        : currentTab?.key === 'tabActive'
          ? { title: t('admin.orders.emptyActive') }
          : currentTab?.key === 'tabToClose'
            ? { title: t('admin.orders.emptyToClose'), hint: t('admin.orders.emptyToCloseHint') }
            : { title: t('admin.orders.emptyList') }

  return (
    <>
      <PageHeader
        title={t('admin.orders.title')}
        intro={
          currentTab?.key === 'tabToConfirm'
            ? t('admin.orders.pendingHint')
            : currentTab?.key === 'tabToClose'
              ? t('admin.orders.toCloseHint')
              : t('admin.orders.autoRefresh')
        }
      />

      <div
        role="group"
        aria-label={t('admin.orders.tabs')}
        className="-mx-4 mb-4 flex scrollbar-none gap-2 overflow-x-auto px-4 py-1 sm:mx-0 sm:flex-wrap sm:px-0"
      >
        {TABS.map((tab) => {
          const active = currentTab === tab
          const count =
            tab.todo && counts ? tab.statuses.reduce((sum, status) => sum + counts[status], 0) : 0
          return (
            <button
              key={tab.key}
              type="button"
              aria-pressed={active}
              onClick={() => openTab(tab)}
              className={cx(
                'inline-flex min-h-11 shrink-0 items-center gap-2 rounded-full px-4 text-sm font-semibold transition-colors',
                active ? 'bg-brand text-on-brand' : 'bg-surface text-muted hover:text-foreground',
              )}
            >
              {t(`admin.orders.${tab.key}`)}{' '}
              {count > 0 && (
                <span
                  className={cx(
                    'min-w-6 rounded-full px-1.5 text-center leading-6 tabular-nums',
                    tab.key === 'tabToConfirm'
                      ? 'bg-cta text-on-cta'
                      : active
                        ? 'bg-on-brand/20'
                        : 'bg-surface-raised text-foreground',
                  )}
                >
                  {count}
                </span>
              )}
            </button>
          )
        })}
        {!currentTab && (
          <span className="inline-flex min-h-11 shrink-0 items-center gap-1 rounded-full bg-brand ps-4 text-sm font-semibold text-on-brand">
            {t('admin.orders.statusFilter', {
              statuses: statuses.map((status) => t(`admin.status.${status}`)).join(', '),
            })}
            <button
              type="button"
              onClick={() => setFilter('status', '')}
              aria-label={t('admin.orders.clearStatus')}
              className="flex size-11 items-center justify-center rounded-full hover:bg-on-brand/15"
            >
              <X aria-hidden className="size-4" />
            </button>
          </span>
        )}
      </div>

      {currentTab?.key === 'tabActive' && (
        <div
          role="group"
          aria-label={t('admin.orders.stages')}
          className="-mx-4 mb-4 flex scrollbar-none gap-2 overflow-x-auto px-4 py-1 sm:mx-0 sm:flex-wrap sm:px-0"
        >
          {ACTIVE.map((status) => {
            const { solid, outline, icon: Icon } = STATUS_STYLE[status]
            const active = stage === status
            return (
              <button
                key={status}
                type="button"
                aria-pressed={active}
                // A second press shows every stage again.
                onClick={() => setActiveStatuses(active ? ACTIVE : [status])}
                className={cx(
                  'inline-flex min-h-11 shrink-0 items-center gap-2 rounded-full border-2 ps-1.5 pe-4 text-sm font-semibold transition-colors',
                  outline,
                  active ? solid : 'bg-surface',
                )}
              >
                <span className={cx('flex size-7 items-center justify-center rounded-full', solid)}>
                  <Icon aria-hidden className="size-4" />
                </span>
                {t(`admin.status.${status}`)}{' '}
                <span className="tabular-nums">{counts?.[status] ?? ''}</span>
              </button>
            )
          })}
        </div>
      )}

      <div className="mb-6">
        <div className="flex items-end gap-2">
          <div className="min-w-0 flex-1 sm:max-w-md">
            <TextField
              label={t('admin.common.search')}
              type="search"
              placeholder={t('admin.orders.searchPlaceholder')}
              value={search}
              onChange={(event) => {
                setSearch(event.target.value)
                if (page > 1) setFilter('page', '')
              }}
            />
          </div>
          <button
            type="button"
            aria-expanded={showFilters}
            aria-controls="order-filters"
            onClick={() => setShowFilters((value) => !value)}
            className="flex min-h-12 shrink-0 items-center gap-2 rounded-xl border border-border bg-surface px-4 text-sm font-semibold"
          >
            <SlidersHorizontal aria-hidden className="size-4" />
            {t('admin.orders.filters')}{' '}
            {activeFilters > 0 && (
              <span className="rounded-full bg-brand px-2 text-xs text-on-brand">
                {activeFilters}
              </span>
            )}
          </button>
        </div>
        <div
          id="order-filters"
          className={cx(
            'mt-3 gap-3 rounded-card bg-surface p-4 sm:grid-cols-3',
            showFilters ? 'grid' : 'hidden',
          )}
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
          <label className="flex min-h-11 w-fit cursor-pointer items-center gap-3 text-sm font-medium sm:col-span-3">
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
        <div className={TICKETS}>
          <Skeleton className="h-[38rem] rounded-card" />
          <Skeleton className="h-[38rem] rounded-card" />
        </div>
      ) : isError ? (
        <ErrorState error={error} onRetry={() => void refetch()} />
      ) : data.results.length === 0 ? (
        <EmptyState {...empty} />
      ) : (
        <>
          {!currentTab?.todo && (
            <p className="mb-4 text-sm font-semibold text-muted">
              {t('admin.orders.count', { count: data.count })}
            </p>
          )}
          <OrderList orders={data.results} now={now} />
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

/** Open orders as tickets, stage by stage, then the closed ones as a history. */
function OrderList({ orders, now }: { orders: AdminOrderSummary[]; now: number }) {
  const open = OPEN.flatMap((status) => orders.filter((order) => order.status === status))
  const closed = orders.filter((order) => !OPEN.includes(order.status))

  return (
    <div className="space-y-10">
      {open.length > 0 && (
        <ul className={TICKETS}>
          {open.map((order) => (
            <li key={order.id}>
              <OrderTicket order={order} now={now} />
            </li>
          ))}
        </ul>
      )}
      {closed.length > 0 && <OrderHistory orders={closed} now={now} />}
    </div>
  )
}
