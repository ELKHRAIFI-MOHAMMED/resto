import { ArrowDown } from 'lucide-react'
import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'

import { scrollBehavior } from '@/lib/scroll'

import type { AdminOrderSummary } from './api'
import { OrderDishes, type DishSize } from './OrderDishes'

/** A dish counts as seen once all but a sliver of it shows. */
const TOLERANCE_PX = 6
const SIZES: DishSize[] = ['large', 'normal', 'small', 'tiny']

const smaller = (fit: { step: number }) =>
  fit.step < SIZES.length - 1 ? { step: fit.step + 1 } : fit

const overflows = (element: HTMLElement) =>
  element.scrollHeight > element.clientHeight + TOLERANCE_PX

/**
 * The part of a ticket that adapts to the order: the customer's note and the
 * dishes share whatever height the card leaves, with the largest photos that
 * fit. When even the smallest do not, the button says how many dishes are
 * still below, so none is confirmed unseen.
 */
export function TicketContents({ order }: { order: AdminOrderSummary }) {
  const { t } = useTranslation()
  const box = useRef<HTMLDivElement>(null)
  const [below, setBelow] = useState(0)
  const [scrolls, setScrolls] = useState(false)
  // An object, so that starting over from the largest size always measures again.
  const [fit, setFit] = useState({ step: 0 })
  const single = order.items.length === 1

  // Before the browser paints: one size down for as long as it overflows.
  useLayoutEffect(() => {
    if (!single && box.current && overflows(box.current)) setFit(smaller)
  }, [single, fit])

  useEffect(() => {
    const element = box.current
    if (!element) return
    const measure = () => {
      const bottom = element.getBoundingClientRect().bottom + TOLERANCE_PX
      const dishes = [...element.querySelectorAll('[data-dish]')]
      setBelow(dishes.filter((dish) => dish.getBoundingClientRect().bottom > bottom).length)
      setScrolls(overflows(element))
    }
    measure()
    element.addEventListener('scroll', measure, { passive: true })
    let seen = `${element.clientWidth}x${element.clientHeight}`
    const onResize = () => {
      const current = `${element.clientWidth}x${element.clientHeight}`
      // Another width or height: look for the best size again, from the largest.
      if (current !== seen) setFit({ step: 0 })
      else if (overflows(element)) setFit(smaller) // a font or a text arrived late
      seen = current
      measure()
    }
    const observer = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(onResize)
    observer?.observe(element)
    for (const child of element.children) observer?.observe(child)
    // The fallback font is wider: measure again with the real one.
    let mounted = true
    if (document.fonts?.status === 'loading')
      void document.fonts.ready.then(() => mounted && setFit({ step: 0 }))
    return () => {
      mounted = false
      element.removeEventListener('scroll', measure)
      observer?.disconnect()
    }
  }, [order.items, order.customer_notes])

  return (
    <div className="relative flex min-h-0 flex-1 flex-col">
      <div
        ref={box}
        role="group"
        aria-label={t('admin.orders.itemsTitle')}
        // Reachable with the keyboard only when there is something to scroll.
        tabIndex={scrolls ? 0 : undefined}
        className="flex min-h-0 flex-1 scrollbar-none flex-col gap-3 overflow-y-auto overscroll-contain px-4 py-1"
      >
        {order.customer_notes && (
          <p className="shrink-0 rounded-lg bg-cta/25 px-3 py-2 text-sm break-words">
            <span className="font-semibold">{t('admin.orders.notes')}</span>{' '}
            <bdi>{order.customer_notes}</bdi>
          </p>
        )}
        <OrderDishes items={order.items} size={single ? 'single' : SIZES[fit.step]} />
      </div>
      {below > 0 && (
        <div className="pointer-events-none absolute inset-x-0 bottom-0 flex justify-center bg-linear-to-t from-surface from-35% to-transparent pt-8 pb-0.5">
          <button
            type="button"
            onClick={() =>
              box.current?.scrollTo({ top: box.current.scrollHeight, behavior: scrollBehavior() })
            }
            className="pointer-events-auto relative flex min-h-9 items-center gap-1.5 rounded-full bg-foreground px-4 text-sm font-semibold text-background after:absolute after:-inset-1"
          >
            {t('admin.orders.moreDishes', { count: below })}
            <ArrowDown aria-hidden className="size-4" />
          </button>
        </div>
      )}
    </div>
  )
}
