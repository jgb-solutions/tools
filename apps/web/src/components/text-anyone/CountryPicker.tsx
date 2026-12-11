import type { CountryCode } from 'libphonenumber-js'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { FieldLabel } from '@/components/tool/sections'
import { useOutsideClick } from '@/components/useOutsideClick'
import { COUNTRIES, searchCountries } from '@jgb/core/countries'

const MAX_RESULTS = 120

/**
 * Country dropdown with search (by name, ISO code or +dial code). Keyboard: type to filter,
 * ↑/↓ to move, Enter to pick, Esc to close.
 */
export function CountryPicker({ value, onSelect, accent }: { value: CountryCode; onSelect: (code: CountryCode) => void; accent: string }) {
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState('')
  const [active, setActive] = useState(0)
  const wrapRef = useRef<HTMLDivElement | null>(null)
  const searchRef = useRef<HTMLInputElement | null>(null)
  const listRef = useRef<HTMLDivElement | null>(null)

  const results = useMemo(() => searchCountries(query).slice(0, MAX_RESULTS), [query])
  const selected = COUNTRIES.find((c) => c.iso2 === value)

  const close = useCallback(() => {
    setOpen(false)
    setQuery('')
  }, [])
  useOutsideClick(wrapRef, close, open)

  useEffect(() => {
    if (open) requestAnimationFrame(() => searchRef.current?.focus())
  }, [open])

  // Keep the keyboard-highlighted country visible while arrowing through the list.
  useEffect(() => {
    listRef.current?.querySelector<HTMLElement>(`[data-index="${active}"]`)?.scrollIntoView({ block: 'nearest' })
  }, [active])

  const choose = (code: CountryCode) => {
    close()
    onSelect(code)
  }

  const onKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Escape') close()
    else if (e.key === 'ArrowDown') {
      e.preventDefault()
      setActive((i) => Math.min(i + 1, results.length - 1))
    } else if (e.key === 'ArrowUp') {
      e.preventDefault()
      setActive((i) => Math.max(i - 1, 0))
    } else if (e.key === 'Enter') {
      e.preventDefault()
      const target = results[active] ?? results[0]
      if (target) choose(target.iso2)
    }
  }

  return (
    <div className="relative z-20" ref={wrapRef}>
      <FieldLabel accent={accent}>Country</FieldLabel>
      <div className="relative">
        <button
          type="button"
          onClick={() => {
            setActive(0)
            setOpen((v) => !v)
          }}
          aria-haspopup="listbox"
          aria-expanded={open}
          className="input flex h-14 cursor-pointer w-full items-center justify-between gap-3 rounded-2xl border-white/10 bg-black/60 px-4 text-base font-semibold text-white transition-all hover:bg-black/55 focus:border-purple-500 focus:outline-none focus:ring-2 focus:ring-purple-500/20"
        >
          <span className="truncate text-left text-lg">{selected ? `${selected.flag} ${selected.dialCode}` : value}</span>
          <span className="shrink-0 text-xs text-purple-300" aria-hidden="true">
            {open ? '▲' : '▼'}
          </span>
        </button>

        {open && (
          <div className="absolute left-0 right-0 z-50 mt-2 overflow-hidden rounded-2xl border border-white/15 bg-slate-950/95 shadow-2xl backdrop-blur-xl">
            <div className="border-b border-white/15 p-3">
              <input
                ref={searchRef}
                type="text"
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value)
                  setActive(0)
                }}
                onKeyDown={onKeyDown}
                role="combobox"
                aria-label="Search countries"
                aria-expanded={open}
                aria-controls="country-listbox"
                aria-activedescendant={results[active] ? `country-${results[active].iso2}` : undefined}
                placeholder="Search country or +code…"
                autoComplete="off"
                className="input h-12 w-full rounded-xl border-white/15 bg-black/50 px-3 text-sm font-medium text-white placeholder:text-slate-400 focus:border-purple-500 focus:outline-none focus:ring-2 focus:ring-purple-500/20"
              />
            </div>

            <div className="max-h-80 overflow-auto" id="country-listbox" role="listbox" ref={listRef}>
              {results.length ? (
                results.map((c, i) => (
                  <button
                    key={c.iso2}
                    id={`country-${c.iso2}`}
                    data-index={i}
                    type="button"
                    role="option"
                    tabIndex={-1}
                    aria-selected={c.iso2 === value}
                    onMouseEnter={() => setActive(i)}
                    onClick={() => choose(c.iso2)}
                    className={`flex w-full cursor-pointer items-center gap-3 px-4 py-3 text-left text-sm transition-colors md:text-[15px] ${
                      i === active
                        ? 'bg-white/10 text-white'
                        : c.iso2 === value
                          ? 'bg-purple-500/15 text-white'
                          : 'text-slate-200 hover:bg-white/8'
                    }`}
                  >
                    <span className="text-xl" aria-hidden="true">
                      {c.flag}
                    </span>
                    <span className="flex-1 font-semibold">{c.label}</span>
                  </button>
                ))
              ) : (
                <div className="px-4 py-4 text-sm text-slate-300">No matches</div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
