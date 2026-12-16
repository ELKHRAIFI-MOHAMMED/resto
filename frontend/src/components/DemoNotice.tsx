import { useTranslation } from 'react-i18next'

/** Shown on demo sites, above everything else. */
export function DemoNotice() {
  const { t } = useTranslation()
  return (
    <p className="bg-foreground px-4 py-1.5 text-center text-xs font-medium text-background">
      {t('demo.notice')}
    </p>
  )
}
