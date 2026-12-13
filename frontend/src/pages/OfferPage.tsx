import { Check, ChevronRight, Minus, Plus } from 'lucide-react'
import { useId, useRef, useState, type FormEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router'

import { Money } from '@/components/Price'
import { ProductImage } from '@/components/ProductImage'
import { QuantityStepper } from '@/components/QuantityStepper'
import { Button, ButtonLink } from '@/components/ui/Button'
import { EmptyState, ErrorState, Skeleton } from '@/components/ui/StateMessage'
import { AddToCartLabel } from '@/features/cart/AddToCartLabel'
import { useAddToCart } from '@/features/cart/useAddToCart'
import { useOffer, useRestaurant } from '@/hooks/useCatalog'
import { cx } from '@/lib/cx'
import { parseMoney } from '@/lib/money'
import { ApiError } from '@/services/api'
import { useCartStore, type CartLine, type CartOfferChoice, type NewCartLine } from '@/store/cart'
import { useToastStore } from '@/store/toast'
import type { Offer, OfferGroup, OfferProduct } from '@/types/catalog'

const INSTRUCTIONS_MAX = 255

/** groupId → productId → how many times it was picked */
type Picks = Record<number, Record<number, number>>

export function OfferPage() {
  const { slug = '' } = useParams()
  const { t } = useTranslation()
  const { data: offer, isPending, isError, error, refetch } = useOffer(slug)

  if (isPending) {
    return (
      <div className="mx-auto w-full max-w-7xl space-y-6 px-4 py-8 sm:px-6">
        <Skeleton className="h-64 w-full rounded-panel" />
        <div className="grid grid-cols-2 gap-3 md:grid-cols-3">
          {Array.from({ length: 6 }, (_, index) => (
            <Skeleton key={index} className="aspect-square rounded-card" />
          ))}
        </div>
      </div>
    )
  }
  if (isError) {
    return (
      <div className="mx-auto w-full max-w-6xl px-4 py-16 sm:px-6">
        {error instanceof ApiError && error.status === 404 ? (
          <>
            <title>{`${t('offers.notFoundTitle')} | ${t('brand.name')}`}</title>
            <meta name="robots" content="noindex" />
            <EmptyState
              title={t('offers.notFoundTitle')}
              hint={t('offers.notFoundText')}
              action={<ButtonLink to="/menu">{t('menu.title')}</ButtonLink>}
            />
          </>
        ) : (
          <ErrorState error={error} onRetry={() => void refetch()} />
        )}
      </div>
    )
  }
  return <OfferView key={offer.id} offer={offer} />
}

function OfferView({ offer }: { offer: Offer }) {
  const { t } = useTranslation()
  const { data: restaurant } = useRestaurant()
  // `?edit=<line key>` opens the offer on a cart line, to change the dishes picked.
  const [searchParams] = useSearchParams()
  const editKey = searchParams.get('edit')
  const editing = useCartStore((state) =>
    editKey
      ? state.lines.find((line) => line.key === editKey && line.offerId === offer.id)
      : undefined,
  )
  const description = offer.description || t('offers.metaFallback', { name: offer.name })

  return (
    <div className="mx-auto w-full max-w-7xl px-4 pt-4 pb-40 sm:px-6 sm:pt-8 md:pb-24">
      <title>{`${offer.name} | ${restaurant?.name ?? t('brand.name')}`}</title>
      <meta name="description" content={description} />
      <meta property="og:title" content={offer.name} />
      <meta property="og:description" content={description} />
      {offer.image && <meta property="og:image" content={offer.image} />}
      {restaurant?.demo_mode && <meta name="robots" content="noindex, nofollow" />}

      <nav aria-label={t('nav.breadcrumb')} className="mb-4 text-sm text-muted">
        <ol className="flex flex-wrap items-center gap-2">
          <li>
            <Link to="/menu" className="hover:text-foreground">
              {t('menu.title')}
            </Link>
          </li>
          <li aria-hidden>
            <ChevronRight className="size-4 rtl:-scale-x-100" />
          </li>
          <li>
            <Link to={{ pathname: '/', hash: 'offres' }} className="hover:text-foreground">
              {t('offers.title')}
            </Link>
          </li>
        </ol>
      </nav>

      <header className="grid overflow-hidden rounded-panel bg-brand text-on-brand md:h-80 md:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)] md:grid-rows-[100%] lg:h-[22rem]">
        <div className="order-2 flex min-h-0 flex-col justify-center p-5 sm:p-8 md:order-1 lg:p-10">
          <p className="text-sm font-semibold opacity-85">{t('offers.badge')}</p>
          <h1 className="mt-1 font-display text-4xl leading-[0.95] sm:text-5xl">{offer.name}</h1>
          {offer.description && (
            <p className="mt-3 line-clamp-3 max-w-prose opacity-90 sm:text-lg">
              {offer.description}
            </p>
          )}
          <p className="mt-5 flex flex-wrap items-center gap-3">
            <span className="rounded-full bg-cta px-4 py-1.5 text-on-cta">
              <Money cents={parseMoney(offer.price)} className="font-price text-2xl" />
            </span>
            <span className="text-sm font-medium opacity-85">
              {t('offers.composeHint', { count: offer.groups.reduce((n, g) => n + g.quantity, 0) })}
            </span>
          </p>
        </div>
        <ProductImage
          src={offer.image}
          alt={offer.name}
          loading="eager"
          fetchPriority="high"
          className="order-1 aspect-[2/1] w-full md:order-2 md:aspect-auto md:h-full"
        />
      </header>

      {editing && (
        <p
          role="status"
          className="mt-6 flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 rounded-card bg-brand/10 px-4 py-3 text-sm font-medium"
        >
          {t('product.editing')}
          <Link
            to="/cart"
            className="text-accent underline underline-offset-4 hover:text-foreground"
          >
            {t('product.cancelEdit')}
          </Link>
        </p>
      )}
      <div className="mt-6">
        <OfferForm key={editing?.key ?? 'new'} offer={offer} editing={editing} />
      </div>
    </div>
  )
}

/** Picks of the edited line that are still possible (the offer may have changed). */
function initialPicks(offer: Offer, editing?: CartLine): Picks {
  const picks: Picks = {}
  for (const group of offer.groups) {
    picks[group.id] = {}
    const previous = editing?.choices?.find((choice) => choice.groupId === group.id)
    let room = group.quantity
    for (const pick of previous?.picks ?? []) {
      const product = group.products.find((item) => item.id === pick.productId)
      if (!product?.is_available || room <= 0) continue
      const count = Math.min(pick.quantity, room)
      picks[group.id] = { ...picks[group.id], [product.id]: count }
      room -= count
    }
  }
  return picks
}

const countOf = (counts: Record<number, number> = {}) =>
  Object.values(counts).reduce((sum, value) => sum + value, 0)

/** Name as written on the order: with the size served, like the backend snapshot. */
const pickName = (product: OfferProduct) =>
  product.variant_name ? `${product.name} (${product.variant_name})` : product.name

function OfferForm({ offer, editing }: { offer: Offer; editing?: CartLine }) {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const addToCart = useAddToCart()
  const replaceLine = useCartStore((state) => state.replaceLine)
  const showToast = useToastStore((state) => state.show)
  const id = useId()

  const [picks, setPicks] = useState<Picks>(() => initialPicks(offer, editing))
  const [quantity, setQuantity] = useState(editing?.quantity ?? 1)
  const [instructions, setInstructions] = useState(editing?.specialInstructions ?? '')

  const missing = offer.groups.find((group) => countOf(picks[group.id]) < group.quantity)
  const unitPrice = parseMoney(offer.price)
  const disabled = !offer.is_available || Boolean(missing)

  const groupRefs = useRef<Record<number, HTMLElement | null>>({})

  const change = (group: OfferGroup, productId: number, delta: number) => {
    const counts = { ...picks[group.id] }
    const next = (counts[productId] ?? 0) + delta
    if (next < 0 || (delta > 0 && countOf(counts) >= group.quantity)) return
    const updated = { ...picks, [group.id]: { ...counts, [productId]: next } }
    setPicks(updated)
    // A group just filled up: bring the next unfinished one into view.
    if (delta > 0 && countOf(updated[group.id]) === group.quantity) {
      const upcoming = offer.groups.find((item) => countOf(updated[item.id]) < item.quantity)
      if (upcoming) {
        window.setTimeout(
          () =>
            groupRefs.current[upcoming.id]?.scrollIntoView?.({
              behavior: 'smooth',
              block: 'start',
            }),
          250,
        )
      }
    }
  }

  const onSubmit = (event: FormEvent) => {
    event.preventDefault()
    if (disabled) return
    const choices: CartOfferChoice[] = offer.groups.map((group) => ({
      groupId: group.id,
      groupName: group.name,
      // In the group's display order, like the backend quote.
      picks: group.products
        .filter((product) => picks[group.id]?.[product.id])
        .map((product) => ({
          productId: product.id,
          name: pickName(product),
          quantity: picks[group.id]?.[product.id] ?? 0,
        })),
    }))
    const line: NewCartLine = {
      productId: null,
      offerId: offer.id,
      choices,
      slug: offer.slug,
      name: offer.name,
      image: offer.image,
      variantId: null,
      variantName: '',
      addonIds: [],
      addonNames: [],
      unitPriceCents: unitPrice,
      quantity,
      specialInstructions: instructions,
    }
    if (editing) {
      replaceLine(editing.key, line)
      showToast({ message: t('cart.updated', { name: offer.name }) })
      navigate('/cart')
    } else {
      addToCart(line)
    }
  }

  const totalRequired = offer.groups.reduce((sum, group) => sum + group.quantity, 0)
  const totalChosen = offer.groups.reduce((sum, group) => sum + countOf(picks[group.id]), 0)
  const percent = totalRequired ? Math.round((totalChosen / totalRequired) * 100) : 0

  return (
    <form
      onSubmit={onSubmit}
      className="grid gap-8 md:grid-cols-[minmax(0,1fr)_20rem] lg:grid-cols-[minmax(0,1fr)_22rem]"
    >
      <div className="min-w-0 space-y-10">
        {/* The steps: one per group, with its progress; tapping jumps to it. */}
        <ol className="sticky top-16 z-20 -mx-4 flex scrollbar-none gap-2 overflow-x-auto border-b border-border bg-background/95 px-4 py-3 backdrop-blur-sm sm:-mx-6 sm:px-6 md:mx-0 md:rounded-full md:border md:px-2 md:py-2">
          {offer.groups.map((group, index) => {
            const chosen = countOf(picks[group.id])
            const done = chosen >= group.quantity
            const current = group.id === missing?.id
            return (
              <li key={group.id} className="shrink-0">
                <button
                  type="button"
                  onClick={() =>
                    groupRefs.current[group.id]?.scrollIntoView?.({
                      behavior: 'smooth',
                      block: 'start',
                    })
                  }
                  aria-current={current ? 'step' : undefined}
                  className={cx(
                    'flex min-h-10 items-center gap-2 rounded-full ps-1.5 pe-4 text-sm font-semibold whitespace-nowrap transition-colors',
                    done
                      ? 'bg-open/12 text-open'
                      : current
                        ? 'bg-brand text-on-brand'
                        : 'bg-surface text-muted',
                  )}
                >
                  <span
                    aria-hidden
                    className={cx(
                      'flex size-7 items-center justify-center rounded-full text-xs',
                      done
                        ? 'bg-open text-white'
                        : current
                          ? 'bg-on-brand/20'
                          : 'bg-surface-raised',
                    )}
                  >
                    {done ? <Check className="size-4" strokeWidth={3} /> : index + 1}
                  </span>
                  {group.name}
                  <span className="tabular-nums opacity-80">
                    {chosen}/{group.quantity}
                  </span>
                </button>
              </li>
            )
          })}
        </ol>

        {offer.groups.map((group, index) => (
          <GroupPicker
            key={group.id}
            ref={(element) => {
              groupRefs.current[group.id] = element
            }}
            step={index + 1}
            group={group}
            counts={picks[group.id] ?? {}}
            onChange={(productId, delta) => change(group, productId, delta)}
          />
        ))}

        <div>
          <label htmlFor={`${id}-instructions`} className="mb-3 flex items-center gap-2">
            <span className="text-lg font-bold">{t('product.instructions')}</span>
            <span className="rounded-full bg-surface-raised px-2 py-0.5 text-xs font-semibold text-muted">
              {t('product.optional')}
            </span>
          </label>
          <textarea
            id={`${id}-instructions`}
            value={instructions}
            onChange={(event) => setInstructions(event.target.value)}
            maxLength={INSTRUCTIONS_MAX}
            rows={2}
            placeholder={t('product.instructionsPlaceholder')}
            className="w-full resize-none rounded-card border border-border bg-surface px-4 py-3 text-foreground placeholder:text-muted focus:border-accent focus:outline-none"
          />
        </div>
      </div>

      {/* Summary: a sticky panel on large screens, a bottom bar on phones. */}
      <aside
        aria-label={t('offers.summaryTitle')}
        className="pb-safe fixed inset-x-0 bottom-0 z-40 border-t border-border bg-surface px-4 pt-3 md:sticky md:top-24 md:self-start md:rounded-panel md:border-0 md:p-6"
      >
        <div className="hidden md:block">
          <h2 className="font-display text-xl">{t('offers.summaryTitle')}</h2>
          <ul className="mt-4 space-y-4">
            {offer.groups.map((group) => {
              const picked = group.products.filter((product) => picks[group.id]?.[product.id])
              return (
                <li key={group.id}>
                  <p className="flex justify-between text-sm font-semibold">
                    {group.name}
                    <span className="text-muted tabular-nums">
                      {countOf(picks[group.id])}/{group.quantity}
                    </span>
                  </p>
                  {picked.length ? (
                    <ul className="mt-2 flex flex-wrap gap-1.5">
                      {picked.map((product) => (
                        <li
                          key={product.id}
                          className="flex items-center gap-1.5 rounded-full bg-surface-raised py-0.5 ps-0.5 pe-2.5 text-sm"
                        >
                          <ProductImage
                            src={product.image}
                            alt=""
                            className="size-6 rounded-full"
                          />
                          {picks[group.id]?.[product.id]}× {product.name}
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="mt-1 text-sm text-muted">{t('offers.nothingYet')}</p>
                  )}
                </li>
              )
            })}
          </ul>
          <div className="my-5 h-px bg-border" />
        </div>

        <div className="mb-3 flex items-center gap-3">
          <div
            role="progressbar"
            aria-label={t('offers.overallProgress')}
            aria-valuemin={0}
            aria-valuemax={totalRequired}
            aria-valuenow={totalChosen}
            className="h-2 flex-1 overflow-hidden rounded-full bg-surface-raised"
          >
            <div
              className={cx(
                'h-full rounded-full transition-[width] duration-300',
                missing ? 'bg-brand' : 'bg-open',
              )}
              style={{ width: `${percent}%` }}
            />
          </div>
          <span className="text-sm font-semibold tabular-nums">
            {totalChosen}/{totalRequired}
          </span>
        </div>
        <p className="mb-3 min-h-5 text-sm font-medium" aria-live="polite">
          {!offer.is_available ? (
            <span className="text-danger">{t('offers.unavailableOffer')}</span>
          ) : missing ? (
            <span className="text-muted">
              {t('offers.remaining', {
                count: missing.quantity - countOf(picks[missing.id]),
                group: missing.name,
              })}
            </span>
          ) : (
            <span className="text-open">{t('offers.complete')}</span>
          )}
        </p>
        <div className="flex items-center gap-3 md:flex-col md:items-stretch">
          <QuantityStepper value={quantity} onChange={setQuantity} label={t('product.quantity')} />
          <Button type="submit" size="lg" disabled={disabled} className="flex-1 justify-between">
            <AddToCartLabel editing={Boolean(editing)} />
            <Money cents={unitPrice * quantity} className="font-price text-lg" />
          </Button>
        </div>
      </aside>
    </form>
  )
}

interface GroupPickerProps {
  ref: (element: HTMLElement | null) => void
  step: number
  group: OfferGroup
  counts: Record<number, number>
  onChange: (productId: number, delta: number) => void
}

function GroupPicker({ ref, step, group, counts, onChange }: GroupPickerProps) {
  const { t } = useTranslation()
  const headingId = useId()
  const chosen = countOf(counts)
  const full = chosen >= group.quantity

  return (
    <section ref={ref} role="group" aria-labelledby={headingId} className="scroll-mt-36">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-x-4 gap-y-1">
        <h2 id={headingId} className="flex items-center gap-3 font-display text-2xl sm:text-3xl">
          <span
            aria-hidden
            className={cx(
              'flex size-9 shrink-0 items-center justify-center rounded-full font-sans text-base font-bold',
              full ? 'bg-open text-white' : 'bg-brand text-on-brand',
            )}
          >
            {full ? <Check className="size-5" strokeWidth={3} /> : step}
          </span>
          {group.name}
        </h2>
        <p
          aria-live="polite"
          className={cx(
            'rounded-full px-3 py-1 text-sm font-semibold tabular-nums',
            full ? 'bg-open/12 text-open' : 'bg-surface-raised text-muted',
          )}
        >
          {t('offers.progress', { chosen, count: group.quantity })}
        </p>
      </div>
      <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        {group.products.map((product) => {
          const count = counts[product.id] ?? 0
          return (
            <li
              key={product.id}
              className={cx(
                'relative flex flex-col overflow-hidden rounded-card border-2 bg-surface transition-colors',
                count > 0 ? 'border-brand' : 'border-transparent',
                !product.is_available && 'opacity-60',
              )}
            >
              <div className="relative">
                <ProductImage
                  src={product.image}
                  alt=""
                  className={cx('aspect-[4/3] w-full', !product.is_available && 'grayscale')}
                />
                {count > 0 && (
                  <span className="absolute start-2 top-2 flex size-8 items-center justify-center rounded-full bg-brand font-bold text-on-brand tabular-nums">
                    {count}
                  </span>
                )}
              </div>
              <div className="flex flex-1 flex-col p-3">
                <p className="leading-snug font-bold">{product.name}</p>
                {product.is_available ? (
                  product.variant_name && (
                    <p className="text-xs text-muted">
                      {t('offers.size', { size: product.variant_name })}
                    </p>
                  )
                ) : (
                  <p className="text-xs font-semibold text-danger">{t('offers.dishUnavailable')}</p>
                )}
                <div className="mt-auto flex items-center justify-end gap-1 pt-3">
                  {count > 0 && (
                    <>
                      <button
                        type="button"
                        onClick={() => onChange(product.id, -1)}
                        aria-label={t('offers.removeOne', { name: product.name })}
                        className="flex size-9 items-center justify-center rounded-full bg-surface-raised text-foreground hover:text-accent"
                      >
                        <Minus aria-hidden className="size-4" strokeWidth={2.5} />
                      </button>
                      <span className="min-w-6 text-center font-bold tabular-nums">{count}</span>
                    </>
                  )}
                  <button
                    type="button"
                    onClick={() => onChange(product.id, 1)}
                    disabled={full || !product.is_available}
                    aria-label={t('offers.addOne', { name: product.name })}
                    className="flex size-9 items-center justify-center rounded-full bg-cta text-on-cta transition-transform active:scale-95 disabled:bg-surface-raised disabled:text-muted"
                  >
                    <Plus aria-hidden className="size-4" strokeWidth={2.5} />
                  </button>
                </div>
              </div>
            </li>
          )
        })}
      </ul>
    </section>
  )
}
