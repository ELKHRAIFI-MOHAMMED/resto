import { useTranslation } from 'react-i18next'

import { cx } from '@/lib/cx'
import type { Category } from '@/types/catalog'

interface CategoryNavProps {
  categories: Category[]
  active: string | null
  onSelect: (slug: string | null) => void
}

export function CategoryNav({ categories, active, onSelect }: CategoryNavProps) {
  const { t } = useTranslation()
  const items = [{ slug: null, name: t('menu.allCategories') }, ...categories]

  return (
    <nav aria-label={t('menu.categoriesLabel')} className="min-w-0">
      <ul className="-mx-4 flex scrollbar-none gap-2 overflow-x-auto px-4 sm:mx-0 sm:px-0">
        {items.map((category) => {
          const isActive = active === category.slug
          return (
            <li key={category.slug ?? 'all'}>
              <button
                type="button"
                aria-pressed={isActive}
                onClick={() => onSelect(category.slug)}
                className={cx(
                  'min-h-10 rounded-full px-4 text-sm font-semibold whitespace-nowrap transition-colors',
                  isActive
                    ? 'bg-brand text-on-brand'
                    : 'border border-border bg-surface text-foreground hover:border-foreground/30',
                )}
              >
                {category.name}
              </button>
            </li>
          )
        })}
      </ul>
    </nav>
  )
}
