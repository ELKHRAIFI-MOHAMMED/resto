/**
 * Restaurant branding applied at runtime: the three colours chosen in the
 * settings become CSS custom properties, and the favicon follows the
 * restaurant's own. Text colours are derived for WCAG contrast, so a pale
 * brand colour can never make labels unreadable.
 *
 * Only strict #RRGGBB values are applied (the API validates them too), so
 * nothing from the settings can inject CSS.
 */
const HEX = /^#[0-9a-f]{6}$/i
const INK = '#15172a'
const WHITE = '#ffffff'
const LIGHT_SURFACE = '#ffffff'

export interface BrandColors {
  primary_color?: string | null
  secondary_color?: string | null
  accent_color?: string | null
}

export const isHexColor = (value: unknown): value is string =>
  typeof value === 'string' && HEX.test(value)

function channels(hex: string): [number, number, number] {
  return [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)) as [number, number, number]
}

export function luminance(hex: string): number {
  const [r, g, b] = channels(hex).map((value) => {
    const c = value / 255
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
  }) as [number, number, number]
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}

export function contrastRatio(first: string, second: string): number {
  const [light, dark] = [luminance(first), luminance(second)].sort((a, b) => b - a) as [
    number,
    number,
  ]
  return (light + 0.05) / (dark + 0.05)
}

/** Ink or white, whichever reads better on `background`. */
export function readableOn(background: string): string {
  return contrastRatio(background, WHITE) >= contrastRatio(background, INK) ? WHITE : INK
}

function toHex(rgb: number[]): string {
  return `#${rgb.map((value) => Math.round(value).toString(16).padStart(2, '0')).join('')}`
}

/** Darken `hex` until it reaches `minimum` contrast on `background` (for brand-coloured text). */
export function ensureContrast(hex: string, background = LIGHT_SURFACE, minimum = 4.5): string {
  let rgb = channels(hex)
  let color = hex.toLowerCase()
  for (let step = 0; step < 20 && contrastRatio(color, background) < minimum; step += 1) {
    rgb = rgb.map((value) => value * 0.88) as [number, number, number]
    color = toHex(rgb)
  }
  return color
}

/** CSS variables for a brand; empty when the colours are missing or malformed. */
export function brandVariables(brand: BrandColors): Record<string, string> {
  const variables: Record<string, string> = {}
  if (isHexColor(brand.primary_color)) {
    variables['--color-brand'] = brand.primary_color
    variables['--color-on-brand'] = readableOn(brand.primary_color)
    // Brand-coloured text on the light theme must stay readable.
    variables['--color-brand-text'] = ensureContrast(brand.primary_color)
  }
  if (isHexColor(brand.secondary_color)) {
    variables['--color-cta'] = brand.secondary_color
    variables['--color-on-cta'] = readableOn(brand.secondary_color)
  }
  if (isHexColor(brand.accent_color)) {
    variables['--color-promo'] = brand.accent_color
    variables['--color-on-promo'] = readableOn(brand.accent_color)
  }
  return variables
}

/** Every variable a brand can set (theme-init.js holds the same list). */
export const BRAND_VARIABLES = [
  '--color-brand',
  '--color-on-brand',
  '--color-brand-text',
  '--color-cta',
  '--color-on-cta',
  '--color-promo',
  '--color-on-promo',
] as const

/** Last brand seen, re-applied by public/theme-init.js before the first paint. */
export const BRAND_STORAGE_KEY = 'restoflow.brand'

export function applyBrand(brand: BrandColors, root: HTMLElement = document.documentElement) {
  const variables = brandVariables(brand)
  for (const name of BRAND_VARIABLES) {
    const value = variables[name]
    if (value) root.style.setProperty(name, value)
    else root.style.removeProperty(name)
  }
  try {
    localStorage.setItem(BRAND_STORAGE_KEY, JSON.stringify(variables))
  } catch {
    /* storage unavailable: the brand still applies, only the cache is lost */
  }
}

/** Point the tab icon at the restaurant's favicon (or keep the default). */
export function applyFavicon(url: string | null | undefined) {
  if (!url) return
  let link = document.querySelector<HTMLLinkElement>('link[rel="icon"]')
  if (!link) {
    link = document.createElement('link')
    link.rel = 'icon'
    document.head.appendChild(link)
  }
  if (link.href !== url) {
    link.removeAttribute('type')
    link.href = url
  }
}
