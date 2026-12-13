import { cx } from '@/lib/cx'
import type { Restaurant } from '@/types/catalog'

interface LogoProps {
  restaurant?: Pick<Restaurant, 'name' | 'logo'>
  fallbackName: string
  className?: string
  /** Inverse colours, for the brand-coloured footer. */
  inverse?: boolean
}

/** The restaurant's logo when one is uploaded, otherwise its name as a wide wordmark. */
export function Logo({ restaurant, fallbackName, className, inverse = false }: LogoProps) {
  const name = restaurant?.name ?? fallbackName
  if (restaurant?.logo) {
    return (
      <img
        src={restaurant.logo}
        alt={name}
        className={cx(
          'h-9 w-auto max-w-40 object-contain sm:h-10',
          // An uploaded logo is drawn for a light background: give it one where
          // the page is dark (brand-coloured footer, dark theme).
          inverse
            ? 'box-content rounded-xl bg-white p-2'
            : 'dark:box-content dark:rounded-lg dark:bg-white dark:p-1',
          className,
        )}
      />
    )
  }
  return (
    <span
      className={cx(
        'font-wordmark text-xl leading-none whitespace-nowrap sm:text-2xl',
        inverse ? 'text-on-brand' : 'text-brand',
        className,
      )}
    >
      {name}
    </span>
  )
}
