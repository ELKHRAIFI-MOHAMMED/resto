import { ChevronRight } from 'lucide-react'
import type { ReactNode } from 'react'
import { Link, type To } from 'react-router'

export function SectionHeading({
  id,
  title,
  intro,
  action,
}: {
  id: string
  title: string
  intro?: ReactNode
  action?: { to: To; label: string }
}) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-x-6 gap-y-2">
      <div>
        <h2 id={id} className="font-display text-3xl sm:text-4xl">
          {title}
        </h2>
        {intro && <p className="mt-2 max-w-xl text-muted">{intro}</p>}
      </div>
      {action && (
        <Link
          to={action.to}
          className="inline-flex min-h-10 items-center gap-1 rounded-full px-3 text-sm font-semibold text-accent hover:bg-surface-raised"
        >
          {action.label}
          <ChevronRight aria-hidden className="size-4 rtl:-scale-x-100" />
        </Link>
      )}
    </div>
  )
}
