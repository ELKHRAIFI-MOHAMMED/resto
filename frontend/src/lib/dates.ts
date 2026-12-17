const LOCALES: Record<string, string> = { fr: 'fr-MA', ar: 'ar-MA', en: 'en-GB' }

const TIME_ZONE = 'Africa/Casablanca'
const MINUTE = 60_000
const DAY = 24 * 60 * MINUTE

const relative = (language: string, numeric: 'always' | 'auto') =>
  new Intl.RelativeTimeFormat(`${LOCALES[language] ?? 'fr-MA'}-u-nu-latn`, {
    numeric,
    style: 'short',
  })

/** Date and time in the restaurant's timezone, with Latin digits. */
export function formatDateTime(value: string, language: string) {
  return new Intl.DateTimeFormat(LOCALES[language] ?? 'fr-MA', {
    dateStyle: 'short',
    timeStyle: 'short',
    timeZone: TIME_ZONE,
    numberingSystem: 'latn',
  }).format(new Date(value))
}

/** Time of day only, for lists already grouped by day. */
export function formatTime(value: string, language: string) {
  return new Intl.DateTimeFormat(LOCALES[language] ?? 'fr-MA', {
    timeStyle: 'short',
    timeZone: TIME_ZONE,
    numberingSystem: 'latn',
  }).format(new Date(value))
}

export const minutesSince = (value: string, now: number) =>
  Math.max(0, Math.floor((now - new Date(value).getTime()) / MINUTE))

/** "il y a 12 min", "il y a 3 h", then the plain date after a day; null under a minute. */
export function formatSince(value: string, now: number, language: string): string | null {
  const minutes = minutesSince(value, now)
  if (minutes < 1) return null
  if (minutes < 60) return relative(language, 'always').format(-minutes, 'minute')
  if (minutes < 24 * 60)
    return relative(language, 'always').format(-Math.floor(minutes / 60), 'hour')
  return formatDateTime(value, language)
}

/** The restaurant's calendar day, as YYYY-MM-DD. */
export const dayKey = (value: string | number) =>
  new Intl.DateTimeFormat('en-CA', {
    timeZone: TIME_ZONE,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date(value))

/** "Aujourd’hui", "Hier", then "Lundi 15 décembre". */
export function formatDay(value: string, now: number, language: string) {
  const key = dayKey(value)
  const daysAgo = [0, 1].find((days) => dayKey(now - days * DAY) === key)
  const label =
    daysAgo === undefined
      ? new Intl.DateTimeFormat(LOCALES[language] ?? 'fr-MA', {
          weekday: 'long',
          day: 'numeric',
          month: 'long',
          timeZone: TIME_ZONE,
          numberingSystem: 'latn',
        }).format(new Date(value))
      : relative(language, 'auto').format(-daysAgo, 'day')
  return label.charAt(0).toUpperCase() + label.slice(1)
}

export interface Day<T> {
  key: string
  title: string
  items: T[]
}

/** Splits an already sorted list into calendar days, each with its title. */
export function groupByDay<T>(
  items: T[],
  dateOf: (item: T) => string,
  now: number,
  language: string,
): Day<T>[] {
  const days: Day<T>[] = []
  for (const item of items) {
    const date = dateOf(item)
    const key = dayKey(date)
    const last = days.at(-1)
    if (last?.key === key) last.items.push(item)
    else days.push({ key, title: formatDay(date, now, language), items: [item] })
  }
  return days
}
