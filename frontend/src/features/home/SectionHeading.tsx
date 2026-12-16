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
    <div className="mb-8 flex flex-wrap items-end justify-between gap-x-8 gap-y-3">
      <div>
        <h2 id={id} className="font-display text-5xl text-balance sm:text-6xl">
          {title}
        </h2>
        {intro && <p className="mt-3 max-w-xl text-lg text-muted">{intro}</p>}
      </div>
      {action && (
        <Link
          to={action.to}
          className="inline-flex min-h-11 items-center font-semibold underline decoration-2 underline-offset-[6px] hover:text-accent"
        >
          {action.label}
        </Link>
      )}
    </div>
  )
}
