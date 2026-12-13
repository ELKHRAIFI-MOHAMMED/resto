import { cx } from '@/lib/cx'
import type { Restaurant } from '@/types/catalog'

type Network = 'instagram' | 'facebook' | 'tiktok'

const LABELS: Record<Network, string> = {
  instagram: 'Instagram',
  facebook: 'Facebook',
  tiktok: 'TikTok',
}

function Glyph({ network }: { network: Network }) {
  const common = {
    viewBox: '0 0 24 24',
    className: 'size-5',
    'aria-hidden': true,
    fill: 'none',
    stroke: 'currentColor',
    strokeWidth: 1.8,
    strokeLinecap: 'round' as const,
    strokeLinejoin: 'round' as const,
  }
  if (network === 'instagram') {
    return (
      <svg {...common}>
        <rect x="3" y="3" width="18" height="18" rx="5" />
        <circle cx="12" cy="12" r="4" />
        <circle cx="17.5" cy="6.5" r="0.6" fill="currentColor" />
      </svg>
    )
  }
  if (network === 'facebook') {
    return (
      <svg {...common}>
        <path d="M14 8.5h2.5V5H14a3.5 3.5 0 0 0-3.5 3.5V11H8v3.5h2.5V21H14v-6.5h2.5l.5-3.5h-3V9a.5.5 0 0 1 .5-.5Z" />
      </svg>
    )
  }
  return (
    <svg {...common}>
      <path d="M14 3v11.5a3.5 3.5 0 1 1-3.5-3.5" />
      <path d="M14 3c.5 2.8 2.3 4.5 5 4.8" />
    </svg>
  )
}

function socialLinks(restaurant?: Restaurant) {
  if (!restaurant) return []
  return (
    [
      ['instagram', restaurant.instagram_url],
      ['facebook', restaurant.facebook_url],
      ['tiktok', restaurant.tiktok_url],
    ] as [Network, string][]
  ).filter(([, href]) => Boolean(href))
}

export function SocialLinks({
  restaurant,
  className,
  itemClassName,
}: {
  restaurant?: Restaurant
  className?: string
  itemClassName?: string
}) {
  const links = socialLinks(restaurant)
  if (!links.length) return null
  return (
    <ul className={cx('flex items-center gap-2', className)}>
      {links.map(([network, href]) => (
        <li key={network}>
          <a
            href={href}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={LABELS[network]}
            title={LABELS[network]}
            className={cx(
              'flex size-11 items-center justify-center rounded-full transition-colors',
              itemClassName,
            )}
          >
            <Glyph network={network} />
          </a>
        </li>
      ))}
    </ul>
  )
}
