import { useTranslation } from 'react-i18next'

import { Money } from '@/components/Price'
import { SelectField, TextField } from '@/components/ui/Field'
import { parseMoney } from '@/lib/money'

import { couponsApi, type AdminCoupon, type AdminCouponInput, type CouponType } from '../api'
import { CrudPage } from '../CrudPage'
import { fieldError } from '../helpers'
import { Checkbox } from '../ui'

/** Form values: dates as yyyy-mm-dd, limits as text so the field can be empty. */
interface Values {
  code: string
  description: string
  discount_type: CouponType
  value: string
  minimum_order_amount: string
  starts_on: string
  ends_on: string
  usage_limit: string
  is_active: boolean
}

/** A stored instant as the calendar day in the restaurant's timezone. */
function toDay(value: string | null): string {
  if (!value) return ''
  // en-CA formats dates as yyyy-mm-dd.
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'Africa/Casablanca' }).format(new Date(value))
}

// Times without an offset are read in the restaurant's timezone by the server.
const startOfDay = (day: string) => (day ? `${day}T00:00:00` : null)
const endOfDay = (day: string) => (day ? `${day}T23:59:59` : null)

function toInput(values: Values): AdminCouponInput {
  return {
    code: values.code.trim().toUpperCase(),
    description: values.description.trim(),
    discount_type: values.discount_type,
    value: values.value,
    minimum_order_amount: values.minimum_order_amount || '0',
    starts_at: startOfDay(values.starts_on),
    expires_at: endOfDay(values.ends_on),
    usage_limit: values.usage_limit ? Number(values.usage_limit) : null,
    is_active: values.is_active,
  }
}

export function CouponsPage() {
  const { t } = useTranslation()

  const describeValue = (coupon: AdminCoupon) =>
    coupon.discount_type === 'percent' ? (
      `${Number(coupon.value)} %`
    ) : (
      <Money cents={parseMoney(coupon.value)} />
    )

  const describeState = (coupon: AdminCoupon) => {
    if (!coupon.is_active) return t('admin.coupons.state.inactive')
    if (coupon.expires_at && new Date(coupon.expires_at) < new Date())
      return t('admin.coupons.state.expired')
    if (coupon.usage_limit != null && coupon.times_used >= coupon.usage_limit)
      return t('admin.coupons.state.exhausted')
    return t('admin.coupons.state.active')
  }

  return (
    <CrudPage<AdminCoupon, Values>
      title={t('admin.coupons.title')}
      newLabel={t('admin.coupons.new')}
      queryKey="coupons"
      intro={<p className="mt-2 max-w-prose text-sm text-muted">{t('admin.coupons.intro')}</p>}
      load={couponsApi.list}
      save={(values, item) =>
        item ? couponsApi.update(item.id, toInput(values)) : couponsApi.create(toInput(values))
      }
      remove={(item) => couponsApi.remove(item.id)}
      nameOf={(item) => item.code}
      toValues={(item) => ({
        code: item?.code ?? '',
        description: item?.description ?? '',
        discount_type: item?.discount_type ?? 'percent',
        value: item?.value ?? '',
        minimum_order_amount: item?.minimum_order_amount ?? '0.00',
        starts_on: toDay(item?.starts_at ?? null),
        ends_on: toDay(item?.expires_at ?? null),
        usage_limit: item?.usage_limit != null ? String(item.usage_limit) : '',
        is_active: item?.is_active ?? true,
      })}
      columns={[
        {
          header: t('admin.coupons.code'),
          cell: (item) => (
            <span dir="ltr" className="font-semibold tracking-wide">
              {item.code}
            </span>
          ),
        },
        { header: t('admin.coupons.discount'), cell: describeValue },
        {
          header: t('admin.coupons.minimum'),
          cell: (item) =>
            parseMoney(item.minimum_order_amount) > 0 ? (
              <Money cents={parseMoney(item.minimum_order_amount)} />
            ) : (
              '—'
            ),
        },
        {
          header: t('admin.coupons.uses'),
          cell: (item) =>
            item.usage_limit != null ? `${item.times_used} / ${item.usage_limit}` : item.times_used,
        },
        { header: t('admin.coupons.expires'), cell: (item) => toDay(item.expires_at) || '—' },
        { header: t('admin.coupons.status'), cell: describeState },
      ]}
      renderForm={(values, set, error) => (
        <>
          <div className="grid gap-4 sm:grid-cols-2">
            <TextField
              label={t('admin.coupons.code')}
              hint={t('admin.coupons.codeHint')}
              dir="ltr"
              maxLength={32}
              autoComplete="off"
              className="uppercase"
              value={values.code}
              error={fieldError(error, 'code')}
              onChange={(event) => set({ code: event.target.value })}
            />
            <TextField
              label={t('admin.coupons.description')}
              optionalLabel={t('admin.common.optional')}
              maxLength={160}
              value={values.description}
              error={fieldError(error, 'description')}
              onChange={(event) => set({ description: event.target.value })}
            />
          </div>
          <div className="grid gap-4 sm:grid-cols-3">
            <SelectField
              label={t('admin.coupons.type')}
              value={values.discount_type}
              onChange={(event) => set({ discount_type: event.target.value as CouponType })}
            >
              <option value="percent">{t('admin.coupons.percent')}</option>
              <option value="fixed">{t('admin.coupons.fixed')}</option>
            </SelectField>
            <TextField
              label={
                values.discount_type === 'percent'
                  ? t('admin.coupons.valuePercent')
                  : t('admin.coupons.valueFixed')
              }
              type="number"
              min="0"
              step={values.discount_type === 'percent' ? '1' : '0.01'}
              max={values.discount_type === 'percent' ? '100' : undefined}
              dir="ltr"
              value={values.value}
              error={fieldError(error, 'value')}
              onChange={(event) => set({ value: event.target.value })}
            />
            <TextField
              label={t('admin.coupons.minimum')}
              hint={t('admin.coupons.minimumHint')}
              type="number"
              min="0"
              step="0.01"
              dir="ltr"
              value={values.minimum_order_amount}
              error={fieldError(error, 'minimum_order_amount')}
              onChange={(event) => set({ minimum_order_amount: event.target.value })}
            />
          </div>
          <div className="grid gap-4 sm:grid-cols-3">
            <TextField
              label={t('admin.coupons.startsOn')}
              optionalLabel={t('admin.common.optional')}
              type="date"
              dir="ltr"
              value={values.starts_on}
              error={fieldError(error, 'starts_at')}
              onChange={(event) => set({ starts_on: event.target.value })}
            />
            <TextField
              label={t('admin.coupons.endsOn')}
              optionalLabel={t('admin.common.optional')}
              type="date"
              dir="ltr"
              value={values.ends_on}
              error={fieldError(error, 'expires_at')}
              onChange={(event) => set({ ends_on: event.target.value })}
            />
            <TextField
              label={t('admin.coupons.usageLimit')}
              hint={t('admin.coupons.usageLimitHint')}
              type="number"
              min="1"
              dir="ltr"
              value={values.usage_limit}
              error={fieldError(error, 'usage_limit')}
              onChange={(event) => set({ usage_limit: event.target.value })}
            />
          </div>
          <Checkbox
            label={t('admin.common.active')}
            hint={t('admin.coupons.activeHint')}
            checked={values.is_active}
            onChange={(is_active) => set({ is_active })}
          />
        </>
      )}
    />
  )
}
