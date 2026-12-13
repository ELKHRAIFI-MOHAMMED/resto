/** Light / dark theme. Light is the default; the choice is remembered. */
export type Theme = 'dark' | 'light'

export const THEME_STORAGE_KEY = 'restoflow.theme'
const THEME_COLORS: Record<Theme, string> = { dark: '#0e1122', light: '#f3f4f8' }

export function currentTheme(): Theme {
  return document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light'
}

export function applyTheme(theme: Theme) {
  const root = document.documentElement
  if (theme === 'dark') root.dataset.theme = 'dark'
  else delete root.dataset.theme
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', THEME_COLORS[theme])
  try {
    window.localStorage.setItem(THEME_STORAGE_KEY, theme)
  } catch {
    // Non-critical: the choice simply won't persist.
  }
}
