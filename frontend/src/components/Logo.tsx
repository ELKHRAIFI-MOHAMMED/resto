import { cx } from '@/lib/cx'
import type { Restaurant } from '@/types/catalog'

interface LogoProps {
  /** Undefined while the profile loads: a blank space of the logo's size is drawn. */
  restaurant?: Pick<Restaurant, 'name' | 'logo'>
  className?: string
  /** Inverse colours, for the brand-coloured footer. */
  inverse?: boolean
}

/**
 * The restaurant's logo when one is uploaded, otherwise its name as a wide
 * wordmark. Nothing is named before the profile arrives, so a client's site
 * never flashes another brand.
 */
export function Logo({ restaurant, className, inverse = false }: LogoProps) {
  if (!restaurant) {
    return <span aria-hidden="true" className={cx('block h-9 w-28 sm:h-10', className)} />
  }
  const name = restaurant.name
  if (restaurant.logo) {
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
