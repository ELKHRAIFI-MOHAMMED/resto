import { UtensilsCrossed } from 'lucide-react'
import { useState, type ImgHTMLAttributes } from 'react'

import { cx } from '@/lib/cx'

interface ProductImageProps extends Omit<ImgHTMLAttributes<HTMLImageElement>, 'src'> {
  src: string | null
  alt: string
}

/**
 * Food photo with a quiet, brand-tinted fallback for dishes that have no
 * photo yet or whose image fails to load.
 */
export function ProductImage({
  src,
  alt,
  className,
  loading = 'lazy',
  ...props
}: ProductImageProps) {
  // Remember which URL failed, so a new src (e.g. after an admin update) is tried again.
  const [failedSrc, setFailedSrc] = useState<string | null>(null)

  if (!src || failedSrc === src) {
    return (
      <div
        // A decorative image (alt="") stays decorative: hidden, not an unnamed img.
        {...(alt ? { role: 'img', 'aria-label': alt } : { 'aria-hidden': true })}
        className={cx(
          'flex items-center justify-center bg-[color-mix(in_oklab,var(--color-brand)_9%,var(--color-surface))]',
          className,
        )}
      >
        <UtensilsCrossed
          aria-hidden
          strokeWidth={1.25}
          className="h-1/3 max-h-12 w-1/3 max-w-12 text-[color-mix(in_oklab,var(--color-brand)_45%,var(--color-surface))]"
        />
      </div>
    )
  }

  return (
    <img
      src={src}
      alt={alt}
      loading={loading}
      decoding="async"
      onError={() => setFailedSrc(src)}
      className={cx('bg-surface-raised object-cover', className)}
      {...props}
    />
  )
}
