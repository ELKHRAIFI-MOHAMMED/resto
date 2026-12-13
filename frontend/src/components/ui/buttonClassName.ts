import { cx } from '@/lib/cx'

/**
 * primary: the one action that moves an order forward (saffron).
 * brand: secondary emphasis on light grounds (brand blue).
 * secondary: outlined, for alternatives. ghost: text-only. danger: destructive.
 */
export type ButtonVariant = 'primary' | 'brand' | 'secondary' | 'ghost' | 'danger'
export type ButtonSize = 'lg' | 'md' | 'sm'

const BASE =
  'inline-flex items-center justify-center gap-2 rounded-full font-semibold transition-[background-color,border-color,color,transform] duration-150 active:scale-[0.98] disabled:pointer-events-none disabled:opacity-45 select-none'

const VARIANTS: Record<ButtonVariant, string> = {
  primary: 'bg-cta text-on-cta hover:bg-[color-mix(in_oklab,var(--color-cta)_88%,black)]',
  brand: 'bg-brand text-on-brand hover:bg-[color-mix(in_oklab,var(--color-brand)_85%,black)]',
  secondary:
    'border border-border bg-surface text-foreground hover:border-[color-mix(in_oklab,var(--color-foreground)_35%,transparent)]',
  ghost: 'text-muted hover:bg-surface-raised hover:text-foreground',
  danger: 'border border-danger/40 text-danger hover:bg-danger/10',
}

const SIZES: Record<ButtonSize, string> = {
  lg: 'min-h-14 px-7 text-base',
  md: 'min-h-12 px-6 text-[0.9375rem]',
  sm: 'min-h-10 px-4 text-sm',
}

/** Button styles, shared by <button>, router links and plain <a> elements. */
export function buttonClassName(
  variant: ButtonVariant = 'primary',
  size: ButtonSize = 'md',
  className?: string,
) {
  return cx(BASE, VARIANTS[variant], SIZES[size], className)
}
