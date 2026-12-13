import { Check, Copy, MessageCircle } from 'lucide-react'
import { useEffect, useRef } from 'react'
import { useTranslation } from 'react-i18next'
import { Link, useLocation, useParams } from 'react-router'

import { OfferChoices } from '@/components/OfferChoices'
import { Money } from '@/components/Price'
import { Button, ButtonLink } from '@/components/ui/Button'
import { buttonClassName } from '@/components/ui/buttonClassName'
import { EmptyState } from '@/components/ui/StateMessage'
import type { OrderPageState } from '@/features/checkout/usePlaceOrder'
import { buildWhatsAppUrl } from '@/features/checkout/whatsapp'
import { useRestaurant } from '@/hooks/useCatalog'
import { cx } from '@/lib/cx'
import { parseMoney } from '@/lib/money'
import { summarizeChoices } from '@/lib/offers'
import { useLastOrderStore } from '@/store/lastOrder'
import { useToastStore } from '@/store/toast'

/**
 * The WhatsApp hand-off. The order is saved but NOT sent: the customer must
 * press Send in WhatsApp. This page never claims otherwise, keeps the
 * reference, and offers to reopen WhatsApp or copy the message.
 */
export function OrderPage() {
  const { reference = '' } = useParams()
  const { t } = useTranslation()
  const location = useLocation()
  const order = useLastOrderStore((state) => state.order)
  const handoffStarted = useLastOrderStore((state) => state.handoffStarted)
  const markHandoffStarted = useLastOrderStore((state) => state.markHandoffStarted)
  const showToast = useToastStore((state) => state.show)
  const { data: restaurant } = useRestaurant()
  const autoOpened = useRef(false)

  const matches = order?.reference === reference
  const whatsappUrl = matches
    ? buildWhatsAppUrl(order.whatsapp.phone, order.whatsapp.message)
    : null
  // Demo site: the message is shown, never sent to a real WhatsApp line.
  const simulated = Boolean(matches && order.whatsapp.simulated)

  // Phones: hand off in this tab right after checkout (once, never on reload).
  const autoOpen = (location.state as OrderPageState | null)?.autoOpen
  useEffect(() => {
    if (!autoOpen || !whatsappUrl || simulated || handoffStarted || autoOpened.current) return
    autoOpened.current = true
    markHandoffStarted()
    window.location.assign(whatsappUrl)
  }, [autoOpen, whatsappUrl, simulated, handoffStarted, markHandoffStarted])

  if (!matches || !whatsappUrl) {
    return (
      <div className="mx-auto w-full max-w-3xl px-4 py-16 sm:px-6">
        <title>{`${t('order.notFoundTitle')} | ${t('brand.name')}`}</title>
        <meta name="robots" content="noindex" />
        <EmptyState
          title={t('order.notFoundTitle')}
          hint={t('order.notFoundText')}
          action={
            restaurant?.whatsapp_number ? (
              <a
                href={`https://wa.me/${restaurant.whatsapp_number}`}
                target="_blank"
                rel="noopener noreferrer"
                className={buttonClassName('secondary')}
              >
                {t('order.contact')}
              </a>
            ) : (
              <ButtonLink to="/menu">{t('order.backToMenu')}</ButtonLink>
            )
          }
        />
      </div>
    )
  }

  const copyMessage = async () => {
    try {
      await navigator.clipboard.writeText(order.whatsapp.message)
      showToast({ message: t('order.copied') })
    } catch {
      // Clipboard unavailable (old browser, permissions): the message stays
      // visible below for manual copying.
      document.getElementById('whatsapp-message')?.scrollIntoView?.({ block: 'center' })
    }
  }

  const steps = [
    { key: 'saved', done: true, label: t('order.stepSaved') },
    { key: 'send', done: handoffStarted && !simulated, label: t('order.stepSend') },
    { key: 'confirm', done: false, label: t('order.stepConfirm') },
  ]

  return (
    <div className="mx-auto w-full max-w-5xl px-4 pt-8 pb-24 sm:px-6 sm:pt-12">
      <title>{`${t('order.metaTitle', { reference })} | ${restaurant?.name ?? t('brand.name')}`}</title>
      <meta name="robots" content="noindex" />

      <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_24rem] lg:gap-12">
        <div>
          <p className="inline-flex items-center gap-2 rounded-full bg-surface px-3 py-1.5 text-sm font-semibold">
            {t('order.saved')}
            {/* Isolated LTR run: aligned with the page, read left to right. */}
            <bdi dir="ltr" className="font-price text-base text-accent">
              {order.reference}
            </bdi>
          </p>
          <h1 className="mt-4 font-display text-3xl text-balance sm:text-4xl">
            {simulated ? t('order.demoTitle') : t('order.title')}
          </h1>

          {/* The real sequence of an order: never claims more than what happened. */}
          <ol className="mt-6 space-y-3">
            {steps.map((step, index) => (
              <li key={step.key} className="flex items-center gap-3">
                <span
                  aria-hidden
                  className={cx(
                    'flex size-8 shrink-0 items-center justify-center rounded-full text-sm font-bold',
                    step.done ? 'bg-open text-white' : 'bg-surface-raised text-muted',
                  )}
                >
                  {step.done ? <Check className="size-4" strokeWidth={3} /> : index + 1}
                </span>
                <span className={step.done ? 'font-semibold' : 'text-muted'}>{step.label}</span>
              </li>
            ))}
          </ol>

          {simulated ? (
            <p className="mt-6 max-w-prose rounded-card bg-cta/25 px-4 py-3 font-medium">
              {t('order.demoText')}
            </p>
          ) : (
            <>
              <p className="mt-6 max-w-prose text-lg">{t('order.instructions')}</p>
              <p className="mt-2 max-w-prose text-sm font-medium text-danger">
                {t('order.notSentYet')}
              </p>
              <div className="mt-6 flex flex-wrap items-center gap-3">
                <a
                  href={whatsappUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={markHandoffStarted}
                  className={buttonClassName('primary', 'lg')}
                >
                  <MessageCircle aria-hidden className="size-5" />
                  {handoffStarted ? t('order.reopen') : t('order.open')}
                </a>
                <Button variant="secondary" size="lg" onClick={() => void copyMessage()}>
                  <Copy aria-hidden className="size-4" />
                  {t('order.copy')}
                </Button>
              </div>
              <p className="mt-4 text-sm text-muted">
                {t('order.fallback')} <bdi dir="ltr">+{order.whatsapp.phone}</bdi>.
              </p>
            </>
          )}
        </div>

        {/* What the restaurant receives, as a WhatsApp message bubble. */}
        <figure className="overflow-hidden rounded-panel bg-[#e7ddd3] dark:bg-[#0b141a]">
          <figcaption className="flex items-center gap-3 bg-[#075e54] px-4 py-3 text-white">
            <span className="flex size-9 items-center justify-center rounded-full bg-white/20">
              <MessageCircle aria-hidden className="size-5" />
            </span>
            <span className="min-w-0">
              <span className="block truncate font-semibold">
                {restaurant?.name ?? t('brand.name')}
              </span>
              <span className="block text-xs opacity-80">{t('order.messagePreview')}</span>
            </span>
          </figcaption>
          <div className="p-4">
            <pre
              id="whatsapp-message"
              dir="auto"
              className="ms-auto max-h-96 w-fit max-w-full overflow-y-auto rounded-xl rounded-se-sm bg-[#d9fdd3] px-3 py-2 font-sans text-[0.8125rem] leading-relaxed whitespace-pre-wrap text-[#111b21] shadow-sm dark:bg-[#005c4b] dark:text-[#e9edef]"
            >
              {order.whatsapp.message}
            </pre>
          </div>
        </figure>
      </div>

      <section
        aria-labelledby="order-summary-title"
        className="mt-10 rounded-panel bg-surface p-5 sm:p-8"
      >
        <h2 id="order-summary-title" className="font-display text-2xl">
          {t('order.summaryTitle')}
        </h2>
        <ul className="mt-6 space-y-3 text-sm">
          {order.items.map((item) => (
            <li key={item.id} className="flex gap-3">
              <span className="text-muted tabular-nums">{item.quantity}×</span>
              <span className="flex-1">
                {item.product_name}
                {(item.variant_name || item.addons.length > 0) && (
                  <span className="block text-xs text-muted">
                    {[item.variant_name, ...item.addons.map((addon) => `+ ${addon.addon_name}`)]
                      .filter(Boolean)
                      .join(', ')}
                  </span>
                )}
                <OfferChoices summary={summarizeChoices(item.choices)} className="text-xs" />
              </span>
              <Money cents={parseMoney(item.line_total)} />
            </li>
          ))}
        </ul>
        <dl className="mt-6 space-y-2 border-t border-border pt-4 text-sm">
          <div className="flex justify-between gap-4">
            <dt className="text-muted">{t('checkout.subtotal')}</dt>
            <dd>
              <Money cents={parseMoney(order.subtotal)} />
            </dd>
          </div>
          {order.order_type === 'delivery' && (
            <div className="flex justify-between gap-4">
              <dt className="text-muted">{t('checkout.delivery_fee')}</dt>
              <dd>
                {parseMoney(order.delivery_fee) === 0 ? (
                  t('checkout.deliveryFree')
                ) : (
                  <Money cents={parseMoney(order.delivery_fee)} />
                )}
              </dd>
            </div>
          )}
          {parseMoney(order.discount_amount) > 0 && (
            <div className="flex justify-between gap-4 font-semibold text-open">
              <dt>{t('order.discount', { code: order.coupon_code })}</dt>
              <dd>
                −<Money cents={parseMoney(order.discount_amount)} />
              </dd>
            </div>
          )}
          <div className="flex items-baseline justify-between gap-4 border-t border-border pt-3 text-lg font-bold">
            <dt>{t('checkout.total')}</dt>
            <dd className="font-price text-2xl">
              <Money cents={parseMoney(order.total)} />
            </dd>
          </div>
        </dl>
        <dl className="mt-8 grid gap-4 text-sm sm:grid-cols-2">
          <div>
            <dt className="text-muted">{t('order.customer')}</dt>
            <dd className="mt-1">
              {order.customer_name}
              <span className="block">
                <bdi dir="ltr">{order.customer_phone}</bdi>
              </span>
            </dd>
          </div>
          <div>
            <dt className="text-muted">
              {order.order_type === 'delivery' ? t('order.deliveryTo') : t('order.pickupAt')}
            </dt>
            {order.order_type === 'delivery' && (
              <dd className="mt-1">
                {order.delivery_address}, {order.city}
                {order.delivery_zone_name && (
                  <span className="block text-muted">{order.delivery_zone_name}</span>
                )}
              </dd>
            )}
          </div>
          {order.customer_notes && (
            <div className="sm:col-span-2">
              <dt className="text-muted">{t('order.notes')}</dt>
              <dd className="mt-1">{order.customer_notes}</dd>
            </div>
          )}
        </dl>
        <div className="mt-10">
          <Link
            to="/menu"
            className="text-sm text-muted underline-offset-4 hover:text-foreground hover:underline"
          >
            {t('order.backToMenu')}
          </Link>
        </div>
      </section>
    </div>
  )
}
