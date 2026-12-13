import { Check, TicketPercent, X } from 'lucide-react'
import { useId, useState, type FormEvent } from 'react'
import { useTranslation } from 'react-i18next'

import { Button } from '@/components/ui/Button'
import { useLanguage } from '@/hooks/useLanguage'
import { formatMoney, parseMoney } from '@/lib/money'

interface CouponFieldProps {
  /** The code the server accepted, or '' when none is applied. */
  applied: string
  /** Discount granted for it, from the quote. */
  discount: string | undefined
  isChecking: boolean
  error: string | null
  onApply: (code: string) => void
  onRemove: () => void
}

/**
 * Promo code entry. The page only forwards the code: the server checks it and
 * computes the discount, which comes back in the quote.
 */
export function CouponField({
  applied,
  discount,
  isChecking,
  error,
  onApply,
  onRemove,
}: CouponFieldProps) {
  const { t } = useTranslation()
  const language = useLanguage()
  const id = useId()
  const [open, setOpen] = useState(false)
  const [draft, setDraft] = useState('')

  if (applied) {
    return (
      <div className="space-y-2">
        <div className="flex items-center gap-3 rounded-card bg-open/10 px-4 py-3 text-sm">
          <Check aria-hidden className="size-5 shrink-0 text-open" strokeWidth={3} />
          <p role="status" className="flex-1 font-semibold">
            {t('checkout.coupon.applied', {
              code: applied,
              amount: formatMoney(parseMoney(discount ?? '0'), language),
            })}
          </p>
          <button
            type="button"
            onClick={() => {
              setDraft('')
              onRemove()
            }}
            aria-label={t('checkout.coupon.remove')}
            title={t('checkout.coupon.remove')}
            className="flex size-9 shrink-0 items-center justify-center rounded-full text-muted hover:bg-surface hover:text-foreground"
          >
            <X aria-hidden className="size-4" />
          </button>
        </div>
        {error && (
          <p role="alert" className="text-sm text-danger">
            {error}
          </p>
        )}
      </div>
    )
  }

  if (!open) {
    return (
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="inline-flex min-h-10 items-center gap-2 text-sm font-semibold text-accent underline-offset-4 hover:underline"
      >
        <TicketPercent aria-hidden className="size-4" />
        {t('checkout.coupon.toggle')}
      </button>
    )
  }

  const submit = (event: FormEvent) => {
    event.preventDefault()
    const code = draft.trim().toUpperCase()
    if (code) onApply(code)
  }

  return (
    // Its own form, outside the order form: Enter applies the code, it never places the order.
    <form onSubmit={submit} noValidate>
      <label htmlFor={id} className="mb-2 block text-sm font-medium">
        {t('checkout.coupon.label')}
      </label>
      <div className="flex gap-2">
        <input
          id={id}
          // Opened on request, so the field the customer asked for takes focus.
          autoFocus
          value={draft}
          onChange={(event) => setDraft(event.target.value)}
          autoComplete="off"
          autoCapitalize="characters"
          spellCheck={false}
          maxLength={32}
          dir="ltr"
          aria-invalid={Boolean(error)}
          aria-describedby={error ? `${id}-error` : undefined}
          className="min-h-12 w-full min-w-0 rounded-xl border border-border bg-background px-4 font-semibold tracking-wide uppercase focus:border-accent focus:outline-none aria-[invalid=true]:border-danger"
        />
        <Button type="submit" variant="secondary" disabled={!draft.trim() || isChecking}>
          {isChecking ? t('checkout.coupon.applying') : t('checkout.coupon.apply')}
        </Button>
      </div>
      {error && (
        <p id={`${id}-error`} role="alert" className="mt-2 text-sm text-danger">
          {error}
        </p>
      )}
    </form>
  )
}
