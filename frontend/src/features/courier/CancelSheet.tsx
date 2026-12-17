import { useState } from 'react'
import { useTranslation } from 'react-i18next'

import { Button } from '@/components/ui/Button'
import { TextField } from '@/components/ui/Field'
import { Sheet } from '@/components/ui/Sheet'

import { CANCELLATION_REASONS, type CancellationReason } from './api'

/** The delivery failed: one press for the reason, a few words when it is another one. */
export function CancelSheet({
  busy,
  failed,
  onCancelOrder,
  onClose,
}: {
  busy: boolean
  failed: boolean
  onCancelOrder: (reason: CancellationReason, note: string) => void
  onClose: () => void
}) {
  const { t } = useTranslation()
  const [reason, setReason] = useState<CancellationReason | null>(null)
  const [note, setNote] = useState('')
  const explained = reason === 'other' ? note.trim() : ''
  const ready = reason !== null && (reason !== 'other' || explained !== '')

  return (
    <Sheet title={t('courier.cancelTitle')} onClose={onClose}>
      <form
        className="space-y-4"
        onSubmit={(event) => {
          event.preventDefault()
          if (reason && ready && !busy) onCancelOrder(reason, explained)
        }}
      >
        <fieldset className="space-y-2">
          <legend className="sr-only">{t('courier.cancelTitle')}</legend>
          {CANCELLATION_REASONS.map((value) => (
            <label
              key={value}
              className="flex min-h-13 cursor-pointer items-center gap-3 rounded-card bg-surface px-4 font-semibold has-checked:ring-2 has-checked:ring-brand"
            >
              <input
                type="radio"
                name="reason"
                value={value}
                checked={reason === value}
                onChange={() => setReason(value)}
                className="size-5 accent-[var(--color-brand)]"
              />
              {t(`courier.reason.${value}`)}
            </label>
          ))}
        </fieldset>
        {reason === 'other' && (
          <TextField
            label={t('courier.cancelNote')}
            value={note}
            maxLength={200}
            required
            onChange={(event) => setNote(event.target.value)}
          />
        )}
        {failed && (
          <p role="alert" className="text-sm text-danger">
            {t('courier.error')}
          </p>
        )}
        <Button
          type="submit"
          variant="danger"
          size="lg"
          className="w-full"
          disabled={!ready || busy}
        >
          {t('courier.cancelOrder')}
        </Button>
      </form>
    </Sheet>
  )
}
