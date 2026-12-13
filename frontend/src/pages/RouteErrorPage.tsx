import { useEffect } from 'react'
import { useTranslation } from 'react-i18next'
import { useRouteError } from 'react-router'

import { Button } from '@/components/ui/Button'

/** Shown instead of a blank page when a screen crashes or its code fails to load. */
export function RouteErrorPage() {
  const { t } = useTranslation()
  const error = useRouteError()
  useEffect(() => {
    console.error(error)
  }, [error])

  return (
    <main className="mx-auto flex min-h-dvh max-w-xl flex-col items-center justify-center gap-4 px-4 py-24 text-center">
      <title>{t('common.crashTitle')}</title>
      <meta name="robots" content="noindex" />
      <h1 className="font-display text-3xl">{t('common.crashTitle')}</h1>
      <p className="text-muted">{t('common.crashText')}</p>
      <div className="flex flex-wrap justify-center gap-3">
        <Button onClick={() => window.location.reload()}>{t('common.reload')}</Button>
        <a href="/" className="inline-flex min-h-11 items-center px-4 font-semibold text-accent">
          {t('notFound.backHome')}
        </a>
      </div>
    </main>
  )
}
