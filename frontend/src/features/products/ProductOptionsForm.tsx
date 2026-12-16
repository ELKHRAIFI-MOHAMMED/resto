import { Check } from 'lucide-react'
import { useId, useState, type FormEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { useNavigate } from 'react-router'

import { Money } from '@/components/Price'
import { QuantityStepper } from '@/components/QuantityStepper'
import { Button } from '@/components/ui/Button'
import { estimateUnitPrice } from '@/features/cart/pricing'
import { AddToCartLabel } from '@/features/cart/AddToCartLabel'
import { useAddToCart } from '@/features/cart/useAddToCart'
import { useLanguage } from '@/hooks/useLanguage'
import { cx } from '@/lib/cx'
import { formatMoney, parseMoney } from '@/lib/money'
import { useCartStore, type CartLine, type NewCartLine } from '@/store/cart'
import { useToastStore } from '@/store/toast'
import type { ProductDetail } from '@/types/catalog'

const INSTRUCTIONS_MAX = 255

interface ProductOptionsFormProps {
  product: ProductDetail
  /** A cart line to edit: the form starts from its choices and replaces it on submit. */
  editing?: CartLine
  /** Inside a bottom sheet: the add bar sticks to the sheet, not to the screen. */
  inSheet?: boolean
  /** Called once the dish is in the cart. */
  onAdded?: () => void
}

/** Options of the edited line that still exist (the menu may have changed since). */
function initialChoices(product: ProductDetail, editing?: CartLine) {
  if (!editing) {
    // The first (usually smallest) size is preselected: one less tap for most orders.
    return {
      variantId: product.variants[0]?.id ?? null,
      addonIds: [],
      quantity: 1,
      instructions: '',
    }
  }
  const variantExists = product.variants.some((item) => item.id === editing.variantId)
  return {
    variantId: variantExists ? editing.variantId : null,
    addonIds: editing.addonIds.filter((addonId) => product.addons.some((a) => a.id === addonId)),
    quantity: editing.quantity,
    instructions: editing.specialInstructions,
  }
}

export function ProductOptionsForm({
  product,
  editing,
  inSheet = false,
  onAdded,
}: ProductOptionsFormProps) {
  const { t } = useTranslation()
  const language = useLanguage()
  const navigate = useNavigate()
  const addToCart = useAddToCart()
  const replaceLine = useCartStore((state) => state.replaceLine)
  const showToast = useToastStore((state) => state.show)
  const id = useId()

  const [initial] = useState(() => initialChoices(product, editing))
  const [variantId, setVariantId] = useState<number | null>(initial.variantId)
  const [addonIds, setAddonIds] = useState<number[]>(initial.addonIds)
  const [quantity, setQuantity] = useState(initial.quantity)
  const [instructions, setInstructions] = useState(initial.instructions)

  const variant = product.variants.find((item) => item.id === variantId) ?? null
  const addons = product.addons.filter((addon) => addonIds.includes(addon.id))
  const needsVariant = product.variants.length > 0 && !variant
  const unitPrice = estimateUnitPrice(product, variant, addons)
  const disabled = !product.is_available || needsVariant

  const toggleAddon = (addonId: number) =>
    setAddonIds((current) =>
      current.includes(addonId)
        ? current.filter((idValue) => idValue !== addonId)
        : [...current, addonId],
    )

  const onSubmit = (event: FormEvent) => {
    event.preventDefault()
    if (disabled) return
    const line: NewCartLine = {
      productId: product.id,
      slug: product.slug,
      name: product.name,
      image: product.image,
      variantId: variant?.id ?? null,
      variantName: variant?.name ?? '',
      addonIds: addons.map((addon) => addon.id),
      addonNames: addons.map((addon) => addon.name),
      unitPriceCents: unitPrice,
      quantity,
      specialInstructions: instructions,
    }
    if (editing) {
      replaceLine(editing.key, line)
      showToast({ message: t('cart.updated', { name: product.name }) })
      navigate('/cart')
    } else {
      addToCart(line)
      onAdded?.()
    }
  }

  const optionClass = (checked: boolean) =>
    cx(
      'flex min-h-14 cursor-pointer items-center gap-3 rounded-card border-2 bg-surface px-4 transition-colors has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-accent',
      checked ? 'border-brand' : 'border-transparent hover:border-border',
    )

  const legend = (title: string, required: boolean, hint?: string) => (
    <legend className="mb-3 flex w-full items-center gap-2">
      <span className="text-lg font-bold">{title}</span>
      <span
        className={cx(
          'rounded-full px-2 py-0.5 text-xs font-semibold',
          required ? 'bg-foreground text-background' : 'bg-surface-raised text-muted',
        )}
      >
        {required ? t('product.required') : t('product.optional')}
      </span>
      {hint && <span className="ms-auto text-sm text-muted">{hint}</span>}
    </legend>
  )

  return (
    <form onSubmit={onSubmit} className="space-y-8">
      <fieldset disabled={!product.is_available} className="space-y-8">
        {product.variants.length > 0 && (
          <fieldset>
            {legend(t('product.variants'), true)}
            <div className="grid gap-2 sm:grid-cols-2">
              {product.variants.map((item) => {
                const delta = parseMoney(item.price_delta)
                const checked = variantId === item.id
                return (
                  <label key={item.id} className={optionClass(checked)}>
                    <input
                      type="radio"
                      name={`${id}-variant`}
                      value={item.id}
                      checked={checked}
                      onChange={() => setVariantId(item.id)}
                      className="sr-only"
                    />
                    <span
                      aria-hidden
                      className={cx(
                        'flex size-5 shrink-0 items-center justify-center rounded-full border-2',
                        checked ? 'border-brand' : 'border-border',
                      )}
                    >
                      {checked && <span className="size-2.5 rounded-full bg-brand" />}
                    </span>
                    <span className="flex-1 font-semibold">{item.name}</span>
                    {delta > 0 && (
                      <bdi className="font-price text-muted">+{formatMoney(delta, language)}</bdi>
                    )}
                  </label>
                )
              })}
            </div>
          </fieldset>
        )}

        {product.addons.length > 0 && (
          <fieldset>
            {legend(
              t('product.addons'),
              false,
              addonIds.length ? t('product.selected', { count: addonIds.length }) : undefined,
            )}
            <div className="grid gap-2 sm:grid-cols-2">
              {product.addons.map((addon) => {
                const checked = addonIds.includes(addon.id)
                return (
                  <label key={addon.id} className={optionClass(checked)}>
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => toggleAddon(addon.id)}
                      className="sr-only"
                    />
                    <span
                      aria-hidden
                      className={cx(
                        'flex size-5 shrink-0 items-center justify-center rounded-md border-2',
                        checked ? 'border-brand bg-brand text-on-brand' : 'border-border',
                      )}
                    >
                      {checked && <Check className="size-3.5" strokeWidth={3} />}
                    </span>
                    <span className="flex-1 font-semibold">{addon.name}</span>
                    <bdi className="font-price text-muted">
                      +{formatMoney(parseMoney(addon.price), language)}
                    </bdi>
                  </label>
                )
              })}
            </div>
          </fieldset>
        )}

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
            aria-describedby={`${id}-instructions-count`}
            className="w-full resize-none rounded-card border border-border bg-surface px-4 py-3 text-foreground placeholder:text-muted focus:border-accent focus:outline-none"
          />
          <p id={`${id}-instructions-count`} className="mt-1 text-end text-xs text-muted">
            {t('product.charactersLeft', { count: INSTRUCTIONS_MAX - instructions.length })}
          </p>
        </div>
      </fieldset>

      {!product.is_available && (
        <p className="rounded-card bg-surface-raised px-4 py-3 font-semibold text-danger">
          {t('product.unavailable')}
        </p>
      )}

      {/* Phones: quantity and the add button stay under the thumb. */}
      <div
        className={cx(
          'pb-safe bottom-0 border-t border-border bg-surface pt-3',
          inSheet
            ? 'sticky z-10 -mx-5 px-5'
            : 'fixed inset-x-0 z-40 px-4 md:static md:border-0 md:bg-transparent md:p-0',
        )}
      >
        {needsVariant && (
          <p className="mb-2 text-sm font-medium text-danger">{t('product.chooseVariant')}</p>
        )}
        <div className="flex items-center gap-3">
          <QuantityStepper value={quantity} onChange={setQuantity} label={t('product.quantity')} />
          <Button type="submit" size="lg" disabled={disabled} className="flex-1 justify-between">
            <AddToCartLabel editing={Boolean(editing)} />
            <Money cents={unitPrice * quantity} className="font-price text-lg" />
          </Button>
        </div>
        <p className="mt-2 hidden text-xs text-muted md:block">{t('product.estimateNote')}</p>
      </div>
    </form>
  )
}
