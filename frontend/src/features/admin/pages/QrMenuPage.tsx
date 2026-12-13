import { useQuery } from '@tanstack/react-query'
import { Download, Printer } from 'lucide-react'
import QRCode from 'qrcode'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'

import { Logo } from '@/components/Logo'
import { Button } from '@/components/ui/Button'
import { TextField } from '@/components/ui/Field'
import { useRestaurant } from '@/hooks/useCatalog'
import i18n from '@/i18n'
import { getDirection, SUPPORTED_LANGUAGES } from '@/i18n/languages'

import { PageHeader, Section } from '../ui'

// M keeps the code readable through a scratched or folded table card.
const QR_OPTIONS = { errorCorrectionLevel: 'M', margin: 2 } as const

/** The address a table QR code opens: the menu of this site. */
function defaultMenuUrl() {
  return `${window.location.origin}/menu`
}

function isWebAddress(value: string) {
  try {
    const url = new URL(value)
    return url.protocol === 'https:' || url.protocol === 'http:'
  } catch {
    return false
  }
}

/** A file name from the restaurant name: "Derb Smash" → "derb-smash". */
function toFilename(name: string) {
  const slug = name
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
  return slug || 'menu'
}

function download(href: string, filename: string) {
  const link = document.createElement('a')
  link.href = href
  link.download = filename
  document.body.append(link)
  link.click()
  link.remove()
}

export function QrMenuPage() {
  const { t } = useTranslation()
  const { data: restaurant } = useRestaurant()
  const [url, setUrl] = useState(defaultMenuUrl)
  const valid = isWebAddress(url.trim())
  const target = url.trim()

  const { data: codes } = useQuery({
    queryKey: ['admin', 'qr', target],
    enabled: valid,
    staleTime: Infinity,
    queryFn: async () => {
      const [svg, png] = await Promise.all([
        QRCode.toString(target, { ...QR_OPTIONS, type: 'svg' }),
        QRCode.toDataURL(target, { ...QR_OPTIONS, width: 1200 }),
      ])
      return { svg: `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`, png }
    },
  })

  const name = restaurant?.name ?? t('brand.name')
  const filename = toFilename(name)

  return (
    <>
      <div className="print:hidden">
        <PageHeader title={t('admin.qr.title')} intro={t('admin.qr.intro')} />
      </div>
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,22rem)] lg:items-start">
        <section className="rounded-panel bg-surface p-5 sm:p-6 print:bg-transparent print:p-0">
          <h2 className="mb-5 text-lg font-bold print:hidden">{t('admin.qr.preview')}</h2>
          {/* The card prints on its own (A6); the rest of the page is hidden in print. */}
          <article
            aria-label={t('admin.qr.cardLabel')}
            className="mx-auto flex w-full max-w-[105mm] flex-col items-center gap-5 rounded-panel bg-brand px-6 py-8 text-center text-on-brand [print-color-adjust:exact] print:mx-0 print:min-h-[148mm] print:w-[105mm] print:break-inside-avoid print:justify-center print:rounded-none"
          >
            <div className="flex min-h-12 items-center justify-center rounded-full bg-surface px-5 py-2">
              <Logo restaurant={restaurant} fallbackName={name} className="text-2xl" />
            </div>
            <div className="w-full max-w-60 rounded-card bg-white p-3">
              {codes ? (
                <img
                  src={codes.svg}
                  alt={t('admin.qr.codeAlt', { url: target })}
                  className="aspect-square w-full"
                />
              ) : (
                <div className="aspect-square w-full" />
              )}
            </div>
            <ul className="space-y-1.5">
              {SUPPORTED_LANGUAGES.map((language) => (
                <li
                  key={language}
                  lang={language}
                  dir={getDirection(language)}
                  className={language === i18n.language ? 'font-display text-xl' : 'font-semibold'}
                >
                  {i18n.getFixedT(language)('admin.qr.scan')}
                </li>
              ))}
            </ul>
            <p dir="ltr" className="text-sm break-all opacity-85">
              {target.replace(/^https?:\/\//, '')}
            </p>
          </article>
        </section>

        <div className="space-y-6 print:hidden">
          <Section title={t('admin.qr.settings')}>
            <TextField
              label={t('admin.qr.url')}
              hint={t('admin.qr.urlHint')}
              type="url"
              dir="ltr"
              value={url}
              onChange={(event) => setUrl(event.target.value)}
              error={valid ? undefined : t('admin.qr.urlInvalid')}
            />
            <div className="mt-5 grid gap-3">
              <Button
                variant="brand"
                disabled={!codes || !valid}
                onClick={() => codes && download(codes.png, `qr-${filename}.png`)}
              >
                <Download aria-hidden className="size-4" />
                {t('admin.qr.downloadPng')}
              </Button>
              <Button
                variant="secondary"
                disabled={!codes || !valid}
                onClick={() => codes && download(codes.svg, `qr-${filename}.svg`)}
              >
                <Download aria-hidden className="size-4" />
                {t('admin.qr.downloadSvg')}
              </Button>
              <Button
                variant="secondary"
                disabled={!codes || !valid}
                onClick={() => window.print()}
              >
                <Printer aria-hidden className="size-4" />
                {t('admin.qr.print')}
              </Button>
            </div>
            <p className="mt-4 text-sm text-muted">{t('admin.qr.tip')}</p>
          </Section>
        </div>
      </div>
    </>
  )
}
