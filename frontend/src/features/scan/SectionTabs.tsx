import { useEffect, useRef, useState, type MouseEvent } from 'react'
import { useTranslation } from 'react-i18next'

import { cx } from '@/lib/cx'
import { scrollBehavior } from '@/lib/scroll'

interface SectionTabsProps {
  sections: { id: string; name: string }[]
}

/**
 * The menu's sections, always at the top of the screen. The tab of the section
 * being read is highlighted and kept in view.
 */
export function SectionTabs({ sections }: SectionTabsProps) {
  const { t } = useTranslation()
  const [active, setActive] = useState(sections[0]?.id)
  const nav = useRef<HTMLElement>(null)
  const ids = sections.map((section) => section.id).join('|')

  useEffect(() => {
    if (!('IntersectionObserver' in window)) return
    // A section is "being read" when it crosses a line a third of the way down.
    const observer = new IntersectionObserver(
      (entries) => {
        const current = entries.find((entry) => entry.isIntersecting)
        if (current) {
          setActive(current.target.id)
          return
        }
        // Back at the very top, above every section.
        const first = document.getElementById(ids.split('|')[0] ?? '')
        if (first && first.getBoundingClientRect().top > window.innerHeight / 3) setActive(first.id)
      },
      { rootMargin: '-33% 0px -66% 0px' },
    )
    for (const id of ids.split('|')) {
      const section = document.getElementById(id)
      if (section) observer.observe(section)
    }
    return () => observer.disconnect()
  }, [ids])

  useEffect(() => {
    const list = nav.current
    const tab = list?.querySelector('[aria-current]')
    if (!list || !tab || !('scrollBy' in list)) return
    const [bar, box] = [list.getBoundingClientRect(), tab.getBoundingClientRect()]
    list.scrollBy({ left: box.left + box.width / 2 - (bar.left + bar.width / 2) })
  }, [active])

  const goTo = (event: MouseEvent, id: string) => {
    const section = document.getElementById(id)
    if (!section) return
    event.preventDefault()
    section.scrollIntoView({ behavior: scrollBehavior(), block: 'start' })
    // Keyboard and screen-reader users continue from the section they chose.
    section.tabIndex = -1
    section.focus({ preventScroll: true })
  }

  return (
    <nav
      ref={nav}
      aria-label={t('menu.categoriesLabel')}
      className="crisp-under sticky top-0 z-20 scrollbar-none overflow-x-auto overscroll-x-contain bg-surface pt-3"
    >
      <ul
        // On wide screens the first tab lines up with the menu below it.
        className="flex w-max min-w-full px-[max(0.25rem,calc((100vw-64rem)/2+0.75rem))]"
      >
        {sections.map((section) => {
          const current = section.id === active
          return (
            <li key={section.id}>
              <a
                href={`#${section.id}`}
                aria-current={current ? 'true' : undefined}
                onClick={(event) => goTo(event, section.id)}
                className={cx(
                  'flex min-h-13 items-center border-b-4 px-3 font-display text-xl whitespace-nowrap -outline-offset-4 transition-colors',
                  current ? 'border-accent text-accent' : 'border-transparent text-foreground',
                )}
              >
                {section.name}
              </a>
            </li>
          )
        })}
      </ul>
    </nav>
  )
}
