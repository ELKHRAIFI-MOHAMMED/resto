import { useMutation, useQueryClient } from '@tanstack/react-query'
import { ChevronLeft, Download, FileSpreadsheet, Upload } from 'lucide-react'
import { useId, useState, type FormEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { Link, useNavigate } from 'react-router'

import { Money } from '@/components/Price'
import { Button } from '@/components/ui/Button'
import { cx } from '@/lib/cx'
import { parseMoney } from '@/lib/money'
import type frAdmin from '@/locales/fr/admin.json'
import { ApiError } from '@/services/api'
import { useToastStore } from '@/store/toast'

import { importApi, type ImportAction, type ImportReport, type ImportRow } from '../api'
import { TABLE, TD, TH } from '../helpers'
import { Checkbox, FormError, PageHeader, Section } from '../ui'

const TEMPLATE_HEADER = [
  'categorie',
  'nom',
  'nom_ar',
  'nom_en',
  'description',
  'description_ar',
  'description_en',
  'prix',
  'prix_promo',
  'disponible',
  'vedette',
]
const TEMPLATE_ROWS = [
  [
    'Burgers',
    'Burger maison',
    'برغر الدار',
    'House burger',
    'Steak, cheddar, oignons',
    '',
    '',
    '55',
    '',
    'oui',
    'oui',
  ],
  ['Boissons', 'Thé à la menthe', 'أتاي بالنعناع', 'Mint tea', '', '', '', '15', '', 'oui', 'non'],
]

const ACTION_TONES: Record<ImportAction, string> = {
  create: 'bg-open/15 text-open',
  update: 'bg-brand/10 text-brand',
  skip: 'bg-surface-raised text-muted',
  error: 'bg-danger/10 text-danger',
}

/** A spreadsheet cell: quoted, and never read as a formula when opened in Excel. */
function csvCell(value: string | number) {
  let text = String(value)
  if (/^[=+\-@\t\r]/.test(text)) text = `'${text}`
  return `"${text.replace(/"/g, '""')}"`
}

function downloadCsv(rows: (string | number)[][], filename: string) {
  // The BOM makes Excel read the file as UTF-8 (accents, Arabic).
  const text = '﻿' + rows.map((row) => row.map(csvCell).join(';')).join('\r\n')
  const url = URL.createObjectURL(new Blob([text], { type: 'text/csv;charset=utf-8' }))
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  document.body.append(link)
  link.click()
  link.remove()
  URL.revokeObjectURL(url)
}

const FILE_ERRORS = [
  'import_file_type',
  'import_file_empty',
  'import_file_too_large',
  'import_unreadable',
  'import_missing_columns',
  'import_too_many_rows',
  'import_has_errors',
] as const
type FileErrorCode = (typeof FILE_ERRORS)[number]
type ImportField = keyof (typeof frAdmin)['admin']['import']['fields']

/** A file the server could not use: say why, in the admin's language. */
function ImportError({ error }: { error: unknown }) {
  const { t } = useTranslation()
  if (!(error instanceof ApiError && (FILE_ERRORS as readonly string[]).includes(error.code)))
    return <FormError error={error} />
  const columns = Array.isArray(error.details?.columns)
    ? (error.details.columns as string[])
        .map((column) => t(`admin.import.fields.${column as ImportField}`))
        .join(', ')
    : ''
  return (
    <p role="alert" className="rounded-card bg-danger/10 px-4 py-3 text-sm font-medium text-danger">
      {t(`admin.import.errors.${error.code as FileErrorCode}`, {
        columns,
        max: Number(error.details?.max_rows ?? 0),
      })}
    </p>
  )
}

export function ImportPage() {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const showToast = useToastStore((state) => state.show)
  const fileId = useId()
  const [file, setFile] = useState<File | null>(null)
  const [updateExisting, setUpdateExisting] = useState(false)
  const [report, setReport] = useState<ImportReport | null>(null)

  const preview = useMutation({
    mutationFn: (selected: File) => importApi.run(selected, { updateExisting, commit: false }),
    onSuccess: setReport,
  })
  const apply = useMutation({
    mutationFn: (selected: File) => importApi.run(selected, { updateExisting, commit: true }),
    onSuccess: (result) => {
      void queryClient.invalidateQueries({ queryKey: ['admin'] })
      void queryClient.invalidateQueries({ queryKey: ['products'] })
      void queryClient.invalidateQueries({ queryKey: ['categories'] })
      showToast({
        message: t('admin.import.done', {
          created: result.summary.create,
          updated: result.summary.update,
        }),
      })
      void navigate('/admin/products')
    },
  })

  // Any change to the file or the option needs a fresh preview before applying.
  const reset = () => {
    setReport(null)
    preview.reset()
    apply.reset()
  }

  const onPreview = (event: FormEvent) => {
    event.preventDefault()
    if (file) preview.mutate(file)
  }

  const describeIssue = (row: ImportRow) =>
    row.errors
      .map(
        (issue) =>
          `${t(`admin.import.fields.${issue.field as ImportField}`)} : ${t(`admin.import.issues.${issue.code}`)}`,
      )
      .join(' · ')

  const downloadErrors = () => {
    if (!report) return
    const rows = report.rows
      .filter((row) => row.action === 'error')
      .map((row) => [row.line, row.category, row.name_fr, describeIssue(row)])
    downloadCsv(
      [
        [
          t('admin.import.line'),
          t('admin.import.category'),
          t('admin.import.name'),
          t('admin.import.problem'),
        ],
        ...rows,
      ],
      'import-erreurs.csv',
    )
  }

  const summary = report?.summary
  const toWrite = summary ? summary.create + summary.update : 0

  return (
    <>
      <Link
        to="/admin/products"
        className="mb-4 inline-flex min-h-10 items-center gap-1 text-sm font-semibold text-muted hover:text-foreground"
      >
        <ChevronLeft aria-hidden className="size-4 rtl:rotate-180" />
        {t('admin.nav.products')}
      </Link>
      <PageHeader title={t('admin.import.title')} intro={t('admin.import.intro')} />

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_20rem] lg:items-start">
        <Section title={t('admin.import.fileTitle')}>
          <form onSubmit={onPreview} className="space-y-5">
            <div>
              <label htmlFor={fileId} className="mb-2 block text-sm font-semibold">
                {t('admin.import.file')}
              </label>
              <input
                id={fileId}
                type="file"
                accept=".csv,.xlsx,text/csv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
                onChange={(event) => {
                  setFile(event.target.files?.[0] ?? null)
                  reset()
                }}
                className="block w-full text-sm file:me-4 file:min-h-10 file:cursor-pointer file:rounded-full file:border-0 file:bg-surface-raised file:px-4 file:font-semibold hover:file:text-accent"
              />
              <p className="mt-2 text-xs text-muted">{t('admin.import.fileHint')}</p>
            </div>
            <Checkbox
              label={t('admin.import.updateExisting')}
              hint={t('admin.import.updateExistingHint')}
              checked={updateExisting}
              onChange={(checked) => {
                setUpdateExisting(checked)
                reset()
              }}
            />
            <ImportError error={preview.error} />
            <Button type="submit" variant="brand" disabled={!file || preview.isPending}>
              <FileSpreadsheet aria-hidden className="size-4" />
              {preview.isPending ? t('admin.import.checking') : t('admin.import.check')}
            </Button>
          </form>
        </Section>

        <Section title={t('admin.import.templateTitle')}>
          <p className="text-sm text-muted">{t('admin.import.templateText')}</p>
          <Button
            variant="secondary"
            size="sm"
            className="mt-4"
            onClick={() => downloadCsv([TEMPLATE_HEADER, ...TEMPLATE_ROWS], 'modele-menu.csv')}
          >
            <Download aria-hidden className="size-4" />
            {t('admin.import.template')}
          </Button>
        </Section>
      </div>

      {report && summary && (
        <section aria-labelledby="import-preview" className="mt-8 space-y-5">
          <h2 id="import-preview" className="font-display text-2xl">
            {t('admin.import.previewTitle')}
          </h2>
          <dl className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {(['create', 'update', 'skip', 'error'] as const).map((action) => (
              <div key={action} className={cx('rounded-card px-4 py-3', ACTION_TONES[action])}>
                <dt className="text-sm font-semibold">{t(`admin.import.summary.${action}`)}</dt>
                <dd className="font-price text-3xl">{summary[action]}</dd>
              </div>
            ))}
          </dl>
          {summary.new_categories.length > 0 && (
            <p className="text-sm">
              {t('admin.import.newCategories', { names: summary.new_categories.join(', ') })}
            </p>
          )}
          {report.ignored_columns.length > 0 && (
            <p className="text-sm text-muted">
              {t('admin.import.ignoredColumns', { names: report.ignored_columns.join(', ') })}
            </p>
          )}

          <div className="overflow-x-auto rounded-2xl border border-border">
            <table className={TABLE}>
              <caption className="sr-only">{t('admin.import.previewTitle')}</caption>
              <thead>
                <tr>
                  <th className={TH}>{t('admin.import.line')}</th>
                  <th className={TH}>{t('admin.import.category')}</th>
                  <th className={TH}>{t('admin.import.name')}</th>
                  <th className={TH}>{t('admin.import.price')}</th>
                  <th className={TH}>{t('admin.import.result')}</th>
                </tr>
              </thead>
              <tbody>
                {report.rows.map((row) => (
                  <tr key={row.line} className={row.action === 'error' ? 'bg-danger/5' : undefined}>
                    <td className={cx(TD, 'text-muted tabular-nums')}>{row.line}</td>
                    <td className={TD}>
                      <bdi>{row.category}</bdi>
                      {row.new_category && row.action !== 'error' && (
                        <span className="ms-2 text-xs font-semibold text-brand">
                          {t('admin.import.newCategory')}
                        </span>
                      )}
                    </td>
                    <td className={TD}>
                      <bdi>{row.name_fr}</bdi>
                    </td>
                    <td className={cx(TD, 'whitespace-nowrap')}>
                      {row.price && <Money cents={parseMoney(row.price)} />}
                      {row.sale_price && (
                        <span className="ms-2 text-promo">
                          <Money cents={parseMoney(row.sale_price)} />
                        </span>
                      )}
                    </td>
                    <td className={TD}>
                      <span
                        className={cx(
                          'inline-block rounded-full px-2.5 py-0.5 text-xs font-bold',
                          ACTION_TONES[row.action],
                        )}
                      >
                        {t(`admin.import.action.${row.action}`)}
                      </span>
                      {row.errors.length > 0 && (
                        <p className="mt-1 text-sm text-danger">{describeIssue(row)}</p>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="flex flex-wrap items-center gap-3 rounded-panel bg-surface p-5">
            {summary.error > 0 ? (
              <>
                <p role="alert" className="flex-1 text-sm font-medium text-danger">
                  {t('admin.import.fixErrors', { count: summary.error })}
                </p>
                <Button variant="secondary" size="sm" onClick={downloadErrors}>
                  <Download aria-hidden className="size-4" />
                  {t('admin.import.errorReport')}
                </Button>
              </>
            ) : (
              <>
                <p className="flex-1 text-sm">
                  {toWrite > 0
                    ? t('admin.import.ready', { created: summary.create, updated: summary.update })
                    : t('admin.import.nothing')}
                </p>
                <ImportError error={apply.error} />
                <Button
                  disabled={toWrite === 0 || apply.isPending || !file}
                  onClick={() => file && apply.mutate(file)}
                >
                  <Upload aria-hidden className="size-4" />
                  {apply.isPending ? t('admin.import.importing') : t('admin.import.apply')}
                </Button>
              </>
            )}
          </div>
        </section>
      )}
    </>
  )
}
