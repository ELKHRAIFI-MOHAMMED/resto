import { Pencil, Trash2 } from 'lucide-react'
import { useEffect } from 'react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router'

import { OfferChoices } from '@/components/OfferChoices'
import { Money } from '@/components/Price'
import { ProductImage } from '@/components/ProductImage'
import { QuantityStepper } from '@/components/QuantityStepper'
import { Button, ButtonLink } from '@/components/ui/Button'
import { EmptyState } from '@/components/ui/StateMessage'
import { DeliveryEstimate } from '@/features/cart/DeliveryEstimate'
import { useCartQuote } from '@/features/cart/useCartQuote'
import { describeOrderError } from '@/features/checkout/errors'
import { useLanguage } from '@/hooks/useLanguage'
import { cx } from '@/lib/cx'
import { parseMoney } from '@/lib/money'
import { cartLineHref, summarizeCartChoices } from '@/lib/offers'
import { selectItemCount, selectSubtotalCents, useCartStore } from '@/store/cart'

export function CartPage() {
  const { t } = useTranslation()
  const language = useLanguage()
  const lines = useCartStore((state) => state.lines)
  const setQuantity = useCartStore((state) => state.setQuantity)
  const removeLine = useCartStore((state) => state.removeLine)
  const count = useCartStore(selectItemCount)
  const estimate = useCartStore(selectSubtotalCents)
  const { quote, error, isPending, lineIssues, pricesChanged } = useCartQuote()
  const dismissPriceNotice = useCartStore((state) => state.dismissPriceNotice)
  useEffect(() => dismissPriceNotice, [dismissPriceNotice]) // clear the notice on leave

  const hasIssues = Object.keys(lineIssues).length > 0
  const blockingError = error && !hasIssues ? describeOrderError(error, t, language).message : null
  const subtotal = quote ? parseMoney(quote.subtotal) : estimate
  const canCheckout = Boolean(quote) && !isPending && !hasIssues && !error

  return (
    <div className="mx-auto w-full max-w-6xl px-4 pt-8 pb-10 sm:px-6 sm:pt-12 lg:pb-24">
      <title>{`${t('cart.title')} | ${t('brand.name')}`}</title>
      <meta name="description" content={t('cart.metaDescription')} />
      <meta name="robots" content="noindex" />

      <h1 className="font-display text-4xl sm:text-5xl">{t('cart.title')}</h1>

      {lines.length === 0 ? (
        <EmptyState
          title={t('cart.empty')}
          hint={t('cart.emptyHint')}
          action={<ButtonLink to="/menu">{t('cart.browse')}</ButtonLink>}
        />
      ) : (
        <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_22rem] lg:gap-10">
          <section aria-label={t('cart.items', { count })}>
            <p className="font-semibold text-muted">{t('cart.items', { count })}</p>
            {pricesChanged && (
              <p
                role="status"
                className="mt-4 rounded-card bg-cta/25 px-4 py-3 text-sm font-medium"
              >
                {t('cart.pricesUpdated')}
              </p>
            )}
            <ul className="mt-4 space-y-3">
              {lines.map((line) => {
                const issue = lineIssues[line.key]
                const editUrl = cartLineHref(line, true)
                const editable =
                  issue !== 'product_not_found' &&
                  issue !== 'product_unavailable' &&
                  issue !== 'offer_not_found'
                return (
                  <li
                    key={line.key}
                    className="flex gap-4 rounded-card bg-surface p-3 sm:gap-5 sm:p-4"
                  >
                    <ProductImage
                      src={line.image}
                      alt=""
                      width={80}
                      height={80}
                      className={cx(
                        'size-20 shrink-0 rounded-xl sm:size-24',
                        issue && 'opacity-50 grayscale',
                      )}
                    />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-baseline gap-4">
                        <Link
                          to={cartLineHref(line)}
                          className="flex-1 leading-snug font-bold hover:text-accent"
                        >
                          {line.name}
                        </Link>
                        <Money
                          cents={line.unitPriceCents * line.quantity}
                          className={cx(
                            'font-price text-lg',
                            issue ? 'text-muted line-through' : 'text-foreground',
                          )}
                        />
                      </div>
                      {(line.variantName || line.addonNames.length > 0) && (
                        <p className="mt-1 text-sm text-muted">
                          {[line.variantName, ...line.addonNames.map((name) => `+ ${name}`)]
                            .filter(Boolean)
                            .join(', ')}
                        </p>
                      )}
                      <OfferChoices summary={summarizeCartChoices(line.choices)} className="mt-1" />
                      {line.specialInstructions && (
                        <p className="mt-1 text-sm text-muted italic">{line.specialInstructions}</p>
                      )}
                      {issue && (
                        <p className="mt-2 text-sm font-medium text-danger">
                          {t(`cart.issues.${issue}`)}{' '}
                          {editable && (
                            <Link
                              to={editUrl}
                              className="underline underline-offset-4 hover:text-foreground"
                            >
                              {t('cart.chooseAgain')}
                            </Link>
                          )}
                        </p>
                      )}
                      <div className="mt-3 flex items-center gap-2">
                        {!issue && (
                          <QuantityStepper
                            size="sm"
                            value={line.quantity}
                            onChange={(quantity) => setQuantity(line.key, quantity)}
                            label={t('cart.quantityOf', { name: line.name })}
                          />
                        )}
                        {editable && (
                          <Link
                            to={editUrl}
                            aria-label={t('cart.edit', { name: line.name })}
                            className="flex h-9 items-center gap-1.5 rounded-full px-3 text-sm font-semibold text-muted transition-colors hover:bg-surface-raised hover:text-foreground"
                          >
                            <Pencil aria-hidden className="size-4" />
                            <span aria-hidden>{t('cart.editShort')}</span>
                          </Link>
                        )}
                        <button
                          type="button"
                          onClick={() => removeLine(line.key)}
                          aria-label={t('cart.remove', { name: line.name })}
                          className="ms-auto flex size-9 items-center justify-center rounded-full text-muted transition-colors hover:bg-surface-raised hover:text-danger"
                        >
                          <Trash2 aria-hidden className="size-4" />
                        </button>
                      </div>
                    </div>
                  </li>
                )
              })}
            </ul>
            <div className="mt-6">
              <Link
                to="/menu"
                className="inline-flex min-h-10 items-center rounded-full px-1 text-sm font-semibold text-accent underline-offset-4 hover:underline"
              >
                {t('cart.continue')}
              </Link>
            </div>
          </section>

          <aside className="pb-safe sticky bottom-0 -mx-4 h-fit rounded-t-panel bg-surface p-5 shadow-float sm:-mx-6 sm:px-6 lg:top-24 lg:bottom-auto lg:mx-0 lg:rounded-panel lg:p-6 lg:shadow-none">
            <div
              className="flex items-baseline justify-between gap-4 text-lg font-bold"
              aria-live="polite"
            >
              <span>{t('cart.subtotal')}</span>
              <Money
                cents={subtotal}
                className={cx('font-price text-2xl', isPending && 'opacity-50')}
              />
            </div>
            {isPending && <p className="mt-1 text-xs text-muted">{t('cart.checking')}</p>}
            <div className="mt-3">
              <DeliveryEstimate subtotalCents={subtotal} />
            </div>
            {(hasIssues || blockingError) && (
              <p role="alert" className="mt-4 text-sm text-danger">
                {blockingError ?? t('cart.fixItems')}
              </p>
            )}
            {canCheckout ? (
              <ButtonLink to="/checkout" size="lg" className="mt-4 w-full">
                {t('cart.checkout')}
              </ButtonLink>
            ) : (
              <Button disabled size="lg" className="mt-4 w-full">
                {t('cart.checkout')}
              </Button>
            )}
            <p className="mt-3 hidden text-xs text-muted lg:block">{t('cart.totalNote')}</p>
          </aside>
        </div>
      )}
    </div>
  )
}
