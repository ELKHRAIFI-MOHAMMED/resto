import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Plus, X } from 'lucide-react'
import { useId, useState, type FormEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { useOutletContext } from 'react-router'

import { Button } from '@/components/ui/Button'
import { TextField } from '@/components/ui/Field'
import { ErrorState, Skeleton } from '@/components/ui/StateMessage'
import { useLanguage } from '@/hooks/useLanguage'
import { isHexColor, readableOn } from '@/lib/brand'
import { weekdayName } from '@/lib/hours'
import { useToastStore } from '@/store/toast'

import {
  BRAND_IMAGES,
  settingsApi,
  type AdminOpeningHour,
  type AdminSettings,
  type BrandImage,
  type StaffUser,
} from '../api'
import { fieldError } from '../helpers'
import { Checkbox, FormError, ImageInput, PageHeader, Section, TranslatedFields } from '../ui'

export function SettingsPage() {
  const { t } = useTranslation()
  const user = useOutletContext<StaffUser>()
  const settings = useQuery({
    queryKey: ['admin', 'settings'],
    queryFn: settingsApi.get,
    enabled: user.is_owner,
  })
  const hours = useQuery({
    queryKey: ['admin', 'hours'],
    queryFn: settingsApi.hours,
    enabled: user.is_owner,
  })

  if (!user.is_owner) {
    return (
      <>
        <PageHeader title={t('admin.settings.title')} />
        <p className="text-muted">{t('admin.common.ownerOnly')}</p>
      </>
    )
  }
  if (settings.isPending || hours.isPending) return <Skeleton className="h-96" />
  if (settings.isError || hours.isError) {
    return (
      <ErrorState error={settings.error ?? hours.error} onRetry={() => void settings.refetch()} />
    )
  }

  return (
    <>
      <PageHeader title={t('admin.settings.title')} intro={t('admin.settings.intro')} />
      <div className="space-y-6">
        <SettingsForm key={settings.dataUpdatedAt} initial={settings.data} />
        <HoursEditor key={hours.dataUpdatedAt} initial={hours.data} />
      </div>
    </>
  )
}

const DEFAULT_COLORS = {
  primary_color: '#2340D8',
  secondary_color: '#FFC21A',
  accent_color: '#E0362C',
} as const
type ColorField = keyof typeof DEFAULT_COLORS

function ColorField({
  field,
  label,
  hint,
  value,
  error,
  onChange,
}: {
  field: ColorField
  label: string
  hint: string
  value: string
  error?: string
  onChange: (value: string) => void
}) {
  const { t } = useTranslation()
  const id = useId()
  return (
    <div>
      <p id={`${id}-label`} className="text-sm font-semibold">
        {label}
      </p>
      <p className="mb-2 text-xs text-muted">{hint}</p>
      <div className="flex items-center gap-3">
        <input
          type="color"
          aria-labelledby={`${id}-label`}
          value={isHexColor(value) ? value.toLowerCase() : DEFAULT_COLORS[field].toLowerCase()}
          onChange={(event) => onChange(event.target.value.toUpperCase())}
          className="size-12 shrink-0 cursor-pointer rounded-xl border border-border bg-surface p-1"
        />
        <div className="min-w-0 flex-1">
          <TextField
            label={t('admin.settings.colorHex', { name: label })}
            value={value}
            dir="ltr"
            maxLength={7}
            spellCheck={false}
            error={error}
            onChange={(event) => onChange(event.target.value.trim())}
          />
        </div>
      </div>
    </div>
  )
}

/** How the chosen colours will look, with the text colour the site will derive. */
function BrandPreview({ values }: { values: AdminSettings }) {
  const { t } = useTranslation()
  const colors = {
    primary: isHexColor(values.primary_color) ? values.primary_color : DEFAULT_COLORS.primary_color,
    secondary: isHexColor(values.secondary_color)
      ? values.secondary_color
      : DEFAULT_COLORS.secondary_color,
    accent: isHexColor(values.accent_color) ? values.accent_color : DEFAULT_COLORS.accent_color,
  }
  return (
    <figure aria-label={t('admin.settings.preview')}>
      <figcaption className="mb-2 text-sm font-semibold">{t('admin.settings.preview')}</figcaption>
      <div
        className="space-y-4 rounded-panel p-5"
        style={{ background: colors.primary, color: readableOn(colors.primary) }}
      >
        <p className="font-display text-2xl leading-tight">{values.name}</p>
        <div className="flex flex-wrap items-center gap-3">
          <span
            className="inline-flex min-h-11 items-center rounded-full px-5 font-bold"
            style={{ background: colors.secondary, color: readableOn(colors.secondary) }}
          >
            {t('admin.settings.previewOrder')}
          </span>
          <span
            className="inline-flex min-h-8 items-center rounded-full px-3 text-sm font-bold"
            style={{ background: colors.accent, color: readableOn(colors.accent) }}
          >
            {t('admin.settings.previewPromo')}
          </span>
        </div>
      </div>
    </figure>
  )
}

interface ImageState {
  files: Partial<Record<BrandImage, File>>
  cleared: BrandImage[]
}

function SettingsForm({ initial }: { initial: AdminSettings }) {
  const { t } = useTranslation()
  const queryClient = useQueryClient()
  const showToast = useToastStore((state) => state.show)
  const [values, setValues] = useState(initial)
  const [images, setImages] = useState<ImageState>({ files: {}, cleared: [] })
  const set = (patch: Partial<AdminSettings>) => setValues((current) => ({ ...current, ...patch }))

  const save = useMutation({
    mutationFn: async () => {
      // Images are uploaded separately; the currency is fixed (MAD).
      const payload = Object.fromEntries(
        Object.entries(values).filter(
          ([field]) => field !== 'currency' && !BRAND_IMAGES.includes(field as BrandImage),
        ),
      ) as Partial<AdminSettings>
      await settingsApi.update({
        ...payload,
        free_delivery_threshold: values.free_delivery_threshold || null,
        delivery_time_minutes: values.delivery_time_minutes || null,
      })
      await settingsApi.saveImages(images.files, images.cleared)
    },
    onSuccess: () => {
      setImages({ files: {}, cleared: [] })
      void queryClient.invalidateQueries({ queryKey: ['admin', 'settings'] })
      void queryClient.invalidateQueries({ queryKey: ['restaurant'] })
      showToast({ message: t('admin.common.saved') })
    },
  })
  const error = save.error
  const text = (field: keyof AdminSettings, label: string, extra: Record<string, unknown> = {}) => (
    <TextField
      label={label}
      value={(values[field] as string | number | null) ?? ''}
      error={fieldError(error, field)}
      onChange={(event) => set({ [field]: event.target.value } as Partial<AdminSettings>)}
      {...extra}
    />
  )
  const translated = (base: string, label: string, multiline = false) => (
    <TranslatedFields
      base={base}
      label={label}
      values={values as never}
      multiline={multiline}
      error={error}
      onChange={(field, value) => set({ [field]: value } as Partial<AdminSettings>)}
    />
  )
  const image = (field: BrandImage, label: string, hint?: string) => (
    <div>
      <ImageInput
        label={label}
        current={images.cleared.includes(field) ? null : initial[field]}
        file={images.files[field] ?? null}
        onSelect={(file) =>
          setImages((current) => ({
            files: { ...current.files, [field]: file ?? undefined },
            cleared: current.cleared.filter((item) => item !== field),
          }))
        }
        onClear={() =>
          setImages((current) => ({
            files: Object.fromEntries(
              Object.entries(current.files).filter(([key]) => key !== field),
            ),
            cleared: [...current.cleared, field],
          }))
        }
      />
      {hint && <p className="mt-2 text-xs text-muted">{hint}</p>}
      {fieldError(error, field) && (
        <p className="mt-2 text-sm text-danger">{fieldError(error, field)}</p>
      )}
    </div>
  )

  const onSubmit = (event: FormEvent) => {
    event.preventDefault()
    save.mutate()
  }

  return (
    <form onSubmit={onSubmit} className="space-y-6">
      <FormError error={error} />
      <Section title={t('admin.settings.identity')}>
        <div className="space-y-5">
          {text('name', t('admin.settings.restaurantName'), { required: true })}
          {translated('tagline', t('admin.settings.tagline'))}
          {translated('description', t('admin.common.description'), true)}
          <div className="grid gap-6 md:grid-cols-2">
            {image('logo', t('admin.settings.logo'))}
            {image('favicon', t('admin.settings.favicon'), t('admin.settings.faviconHint'))}
          </div>
        </div>
      </Section>

      <Section
        title={t('admin.settings.branding')}
        aside={
          <button
            type="button"
            onClick={() => set({ ...DEFAULT_COLORS })}
            className="text-sm font-semibold text-accent hover:underline"
          >
            {t('admin.settings.resetColors')}
          </button>
        }
      >
        <p className="mb-5 text-sm text-muted">{t('admin.settings.brandingHint')}</p>
        <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
          <div className="space-y-5">
            <ColorField
              field="primary_color"
              label={t('admin.settings.primaryColor')}
              hint={t('admin.settings.primaryHint')}
              value={values.primary_color}
              error={fieldError(error, 'primary_color')}
              onChange={(primary_color) => set({ primary_color })}
            />
            <ColorField
              field="secondary_color"
              label={t('admin.settings.secondaryColor')}
              hint={t('admin.settings.secondaryHint')}
              value={values.secondary_color}
              error={fieldError(error, 'secondary_color')}
              onChange={(secondary_color) => set({ secondary_color })}
            />
            <ColorField
              field="accent_color"
              label={t('admin.settings.accentColor')}
              hint={t('admin.settings.accentHint')}
              value={values.accent_color}
              error={fieldError(error, 'accent_color')}
              onChange={(accent_color) => set({ accent_color })}
            />
          </div>
          <BrandPreview values={values} />
        </div>
      </Section>

      <Section title={t('admin.settings.homepage')}>
        <p className="mb-5 text-sm text-muted">{t('admin.settings.homepageHint')}</p>
        <div className="space-y-5">
          {translated('announcement', t('admin.settings.announcement'))}
          {translated('hero_title', t('admin.settings.heroTitle'))}
          {translated('hero_subtitle', t('admin.settings.heroSubtitle'), true)}
          <div className="grid gap-6 md:grid-cols-2">
            {image('hero_image', t('admin.settings.heroImage'), t('admin.settings.heroImageHint'))}
            {image('hero_image_mobile', t('admin.settings.heroImageMobile'))}
          </div>
        </div>
      </Section>

      <div className="grid gap-6 lg:grid-cols-2">
        <Section title={t('admin.settings.contact')}>
          <div className="space-y-4">
            {text('whatsapp_number', t('admin.settings.whatsapp'), {
              dir: 'ltr',
              inputMode: 'tel',
              hint: t('admin.settings.whatsappHint'),
            })}
            {text('phone', t('admin.settings.phone'), { dir: 'ltr', inputMode: 'tel' })}
            {text('email', t('admin.settings.email'), { type: 'email', dir: 'ltr' })}
            {text('address', t('admin.settings.address'))}
            {text('city', t('admin.settings.city'))}
          </div>
        </Section>
        <Section title={t('admin.settings.ordering')}>
          <div className="space-y-4">
            <Checkbox
              label={t('admin.settings.acceptingOrders')}
              checked={values.is_accepting_orders}
              onChange={(is_accepting_orders) => set({ is_accepting_orders })}
            />
            <Checkbox
              label={t('admin.settings.deliveryEnabled')}
              checked={values.delivery_enabled}
              onChange={(delivery_enabled) => set({ delivery_enabled })}
            />
            <Checkbox
              label={t('admin.settings.pickupEnabled')}
              checked={values.pickup_enabled}
              onChange={(pickup_enabled) => set({ pickup_enabled })}
            />
            <Checkbox
              label={t('admin.settings.autoAssign')}
              hint={t('admin.settings.autoAssignHint')}
              checked={values.auto_assign_couriers}
              onChange={(auto_assign_couriers) => set({ auto_assign_couriers })}
            />
            {text('minimum_order_amount', t('admin.settings.minimumOrder'), {
              type: 'number',
              min: 0,
              step: '0.01',
              dir: 'ltr',
            })}
            {text('free_delivery_threshold', t('admin.settings.freeDelivery'), {
              type: 'number',
              min: 0,
              step: '0.01',
              dir: 'ltr',
              hint: t('admin.settings.freeDeliveryHint'),
            })}
            {text('delivery_time_minutes', t('admin.settings.deliveryTime'), {
              type: 'number',
              min: 5,
              max: 240,
              dir: 'ltr',
              hint: t('admin.settings.deliveryTimeHint'),
            })}
          </div>
        </Section>
      </div>

      <Section title={t('admin.settings.seo')}>
        <div className="space-y-5">
          {translated('meta_description', t('admin.settings.metaDescription'), true)}
          <p className="-mt-2 text-xs text-muted">{t('admin.settings.metaDescriptionHint')}</p>
          {image('share_image', t('admin.settings.shareImage'), t('admin.settings.shareImageHint'))}
        </div>
      </Section>

      <Section title={t('admin.settings.social')}>
        <div className="grid gap-4 md:grid-cols-2">
          {text('instagram_url', 'Instagram', { type: 'url', dir: 'ltr' })}
          {text('facebook_url', 'Facebook', { type: 'url', dir: 'ltr' })}
          {text('tiktok_url', 'TikTok', { type: 'url', dir: 'ltr' })}
          {text('google_maps_url', t('admin.settings.maps'), { type: 'url', dir: 'ltr' })}
        </div>
      </Section>
      <div className="sticky bottom-4 z-10 flex justify-end">
        <Button type="submit" size="lg" disabled={save.isPending} className="shadow-float">
          {save.isPending ? t('admin.common.saving') : t('admin.common.save')}
        </Button>
      </div>
    </form>
  )
}

const short = (value: string | null) => (value ? value.slice(0, 5) : '')

function HoursEditor({ initial }: { initial: AdminOpeningHour[] }) {
  const { t } = useTranslation()
  const language = useLanguage()
  const queryClient = useQueryClient()
  const showToast = useToastStore((state) => state.show)
  // One list of slots per weekday; an empty list means closed.
  const [week, setWeek] = useState(() =>
    Array.from({ length: 7 }, (_, weekday) =>
      initial
        .filter((slot) => slot.weekday === weekday && !slot.is_closed)
        .map((slot) => ({ opens_at: short(slot.opens_at), closes_at: short(slot.closes_at) })),
    ),
  )
  const save = useMutation({
    mutationFn: () =>
      settingsApi.saveHours(
        week.flatMap((slots, weekday): AdminOpeningHour[] =>
          slots.length
            ? slots.map((slot) => ({
                weekday,
                opens_at: slot.opens_at,
                closes_at: slot.closes_at,
                is_closed: false,
              }))
            : [{ weekday, opens_at: null, closes_at: null, is_closed: true }],
        ),
      ),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['admin', 'hours'] })
      void queryClient.invalidateQueries({ queryKey: ['restaurant'] })
      showToast({ message: t('admin.common.saved') })
    },
  })
  const update = (
    weekday: number,
    index: number,
    patch: Partial<{ opens_at: string; closes_at: string }>,
  ) =>
    setWeek((current) =>
      current.map((slots, day) =>
        day === weekday
          ? slots.map((slot, i) => (i === index ? { ...slot, ...patch } : slot))
          : slots,
      ),
    )

  return (
    <Section title={t('admin.settings.hours')}>
      <p className="mb-4 text-sm text-muted">{t('admin.settings.overnightHint')}</p>
      <FormError error={save.error} />
      <div className="divide-y divide-border">
        {week.map((slots, weekday) => (
          <div key={weekday} className="grid gap-3 py-4 md:grid-cols-[10rem_minmax(0,1fr)]">
            <p className="capitalize">{weekdayName(weekday, language)}</p>
            <div className="space-y-2">
              {slots.length === 0 && (
                <p className="text-sm text-muted">{t('admin.settings.closedDay')}</p>
              )}
              {slots.map((slot, index) => (
                <div key={index} className="flex flex-wrap items-end gap-3">
                  <TextField
                    label={t('admin.settings.opensAt')}
                    type="time"
                    dir="ltr"
                    required
                    value={slot.opens_at}
                    onChange={(event) => update(weekday, index, { opens_at: event.target.value })}
                  />
                  <TextField
                    label={t('admin.settings.closesAt')}
                    type="time"
                    dir="ltr"
                    required
                    value={slot.closes_at}
                    onChange={(event) => update(weekday, index, { closes_at: event.target.value })}
                  />
                  <button
                    type="button"
                    aria-label={t('admin.settings.removeSlot')}
                    onClick={() =>
                      setWeek((current) =>
                        current.map((day, i) =>
                          i === weekday ? day.filter((_, j) => j !== index) : day,
                        ),
                      )
                    }
                    className="mb-1 flex size-10 items-center justify-center rounded-full text-muted hover:bg-surface-raised hover:text-danger"
                  >
                    <X aria-hidden className="size-4" />
                  </button>
                </div>
              ))}
              <button
                type="button"
                onClick={() =>
                  setWeek((current) =>
                    current.map((day, i) =>
                      i === weekday ? [...day, { opens_at: '12:00', closes_at: '15:00' }] : day,
                    ),
                  )
                }
                className="inline-flex items-center gap-2 text-sm text-accent hover:underline"
              >
                <Plus aria-hidden className="size-4" />
                {t('admin.settings.addSlot')}
              </button>
            </div>
          </div>
        ))}
      </div>
      <div className="mt-4 flex justify-end">
        <Button onClick={() => save.mutate()} disabled={save.isPending}>
          {save.isPending ? t('admin.common.saving') : t('admin.settings.saveHours')}
        </Button>
      </div>
    </Section>
  )
}
