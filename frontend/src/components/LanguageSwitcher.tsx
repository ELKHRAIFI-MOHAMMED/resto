import { useTranslation } from 'react-i18next'

import { LANGUAGE_META, SUPPORTED_LANGUAGES } from '@/i18n/languages'
import { cx } from '@/lib/cx'

export function LanguageSwitcher() {
  const { t, i18n } = useTranslation()

  return (
    <>
      {/* Phones: one compact native select keeps the header within 360 px. */}
      <select
        aria-label={t('language.label')}
        value={i18n.resolvedLanguage}
        onChange={(event) => void i18n.changeLanguage(event.target.value)}
        className="min-h-10 rounded-full border border-border bg-surface px-2.5 text-sm font-medium text-foreground sm:hidden"
      >
        {SUPPORTED_LANGUAGES.map((language) => (
          <option key={language} value={language} lang={language}>
            {LANGUAGE_META[language].shortLabel}
          </option>
        ))}
      </select>
      <div
        role="group"
        aria-label={t('language.label')}
        className="hidden items-center rounded-full bg-surface-raised p-1 sm:flex"
      >
        {SUPPORTED_LANGUAGES.map((language) => {
          const { nativeName, shortLabel } = LANGUAGE_META[language]
          const isActive = i18n.resolvedLanguage === language
          return (
            <button
              key={language}
              type="button"
              lang={language}
              aria-pressed={isActive}
              aria-label={t('language.switchTo', { language: nativeName })}
              title={nativeName}
              onClick={() => void i18n.changeLanguage(language)}
              className={cx(
                'min-h-8 rounded-full px-3 text-sm font-medium transition-colors',
                isActive
                  ? 'bg-surface text-foreground shadow-sm'
                  : 'text-muted hover:text-foreground',
              )}
            >
              {shortLabel}
            </button>
          )
        })}
      </div>
    </>
  )
}
