import { useCallback, useEffect, useId, useRef, useState } from 'react'
import { FaChevronLeft, FaChevronRight } from 'react-icons/fa'
import type { CategoryId } from '@/tools'
import { useT } from '@/lib/i18n'
import { type LocalCategory, useLocalCategories } from '@/lib/local-tools'

type Chip = { id: CategoryId | undefined; label: string; icon?: LocalCategory['icon'] }

/**
 * Homepage category filter: one tappable pill per category with its number of tools (for the
 * current search, which lives in the top bar). One line on every screen: on
 * phones the row scrolls sideways with ‹ › arrows at its right instead of a scrollbar (
 * for every sideways list, as the starter's ScrollRow). The arrows hide when every pill fits.
 */
export function ToolFilterBar({
  category,
  counts,
  onCategory,
}: {
  category: CategoryId | undefined
  counts: Record<CategoryId | 'all', number>
  onCategory: (c: CategoryId | undefined) => void
}) {
  const t = useT()
  const categories = useLocalCategories()
  const chips: Chip[] = [
    { id: undefined, label: t('site.home.all') },
    ...categories.map((c) => ({ id: c.id, label: c.short, icon: c.icon })),
  ]
  const id = useId()
  const track = useRef<HTMLDivElement>(null)
  // Until measured (prerendered HTML) assume the row overflows on phones; md+ always fits.
  const [edges, setEdges] = useState({ start: true, end: false, fits: false })

  const measure = useCallback(() => {
    const el = track.current
    if (!el) return
    setEdges({
      start: el.scrollLeft <= 4,
      end: el.scrollLeft + el.clientWidth >= el.scrollWidth - 4,
      fits: el.scrollWidth <= el.clientWidth + 4,
    })
  }, [])

  useEffect(() => {
    const el = track.current
    if (!el) return
    const observer = new ResizeObserver(measure)
    observer.observe(el)
    return () => observer.disconnect()
  }, [measure])

  function move(direction: 1 | -1) {
    const el = track.current
    if (!el) return
    const item = el.firstElementChild?.getBoundingClientRect().width ?? 0
    const distance = Math.max(el.clientWidth - item, item, 1)
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    el.scrollBy({ left: direction * distance, behavior: reduced ? 'auto' : 'smooth' })
  }

  const fade = edges.fits || (edges.start && edges.end) ? undefined : edges.start ? 'end' : edges.end ? 'start' : 'both'

  return (
    <div className="flex items-center gap-2">
      <div
        id={id}
        ref={track}
        role="group"
        aria-label={t('site.home.filterLabel')}
        onScroll={measure}
        data-fade={fade}
        className="scroll-row min-w-0 flex-1 gap-1.5"
      >
        {chips.map((chip) => {
          const active = chip.id === category
          const count = counts[chip.id ?? 'all']
          const empty = count === 0 && !active
          return (
            <button
              key={chip.id ?? 'all'}
              type="button"
              aria-pressed={active}
              disabled={empty}
              onClick={() => onCategory(chip.id)}
              className={`inline-flex h-8 items-center gap-1.5 whitespace-nowrap rounded-full border px-3 text-sm font-semibold transition-colors ${
                active
                  ? 'border-white bg-white text-slate-950'
                  : empty
                    ? 'cursor-not-allowed border-white/5 text-slate-500'
                    : 'border-white/12 bg-white/5 text-slate-100 hover:border-white/25 hover:bg-white/10'
              }`}
            >
              {chip.icon && <chip.icon className="text-[11px] opacity-80" aria-hidden="true" />}
              {chip.label} <span className={`tabular-nums ${active ? 'text-slate-600' : 'text-slate-400'}`}>{count}</span>
            </button>
          )
        })}
      </div>
      <div className={`flex shrink-0 gap-1.5 md:hidden ${edges.fits ? 'hidden' : ''}`} data-scroll-arrows="">
        <ArrowButton side="left" disabled={edges.start} controls={id} onClick={() => move(-1)} />
        <ArrowButton side="right" disabled={edges.end} controls={id} onClick={() => move(1)} />
      </div>
    </div>
  )
}

function ArrowButton({
  side,
  disabled,
  controls,
  onClick,
}: {
  side: 'left' | 'right'
  disabled: boolean
  controls: string
  onClick: () => void
}) {
  const t = useT()
  const Icon = side === 'left' ? FaChevronLeft : FaChevronRight
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-label={t(`site.home.scrollCategories.${side}`)}
      aria-controls={controls}
      className="inline-flex size-9 items-center justify-center rounded-full border border-white/15 bg-white/5 text-slate-200 transition hover:border-[#F7961D] hover:text-[#F7961D] disabled:pointer-events-none disabled:opacity-35"
    >
      <Icon className="text-xs" aria-hidden="true" />
    </button>
  )
}
