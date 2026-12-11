import { useCallback, useRef, useState } from 'react'
import type { IconType } from 'react-icons'
import { FieldLabel } from '@/components/tool/sections'
import { useOutsideClick } from '@/components/useOutsideClick'

/** One choice in an OptionPicker: its icon and the classes that tint it when picked. */
export type PickerOption<Id extends string> = {
  id: Id
  name: string
  icon: IconType
  /** Background and border classes of the picked option. */
  tint: string
  /** Text color classes of the picked option. */
  text: string
}

type Props<Id extends string> = {
  label: string
  options: readonly PickerOption<Id>[]
  value: Id
  onChange: (id: Id) => void
  accent: string
  /** Focus ring classes of the button, e.g. 'focus:ring-purple-500/20'. */
  ring: string
  /** Color class of the ▲/▼ arrow. */
  arrow: string
}

/** A dropdown (listbox) of icon options with full keyboard support: ↑/↓, Enter/Space, Esc. */
export function OptionPicker<Id extends string>({ label, options, value, onChange, accent, ring, arrow }: Props<Id>) {
  const [open, setOpen] = useState(false)
  const [active, setActive] = useState(0)
  const wrapRef = useRef<HTMLDivElement | null>(null)
  const buttonRef = useRef<HTMLButtonElement | null>(null)
  const selectedIndex = Math.max(
    0,
    options.findIndex((o) => o.id === value),
  )
  const selected = options[selectedIndex]

  useOutsideClick(
    wrapRef,
    useCallback(() => setOpen(false), []),
    open,
  )

  const choose = (id: Id) => {
    onChange(id)
    setOpen(false)
    buttonRef.current?.focus()
  }

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Escape') {
      e.preventDefault()
      setOpen(false)
      buttonRef.current?.focus()
    } else if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault()
      if (!open) {
        setActive(selectedIndex)
        setOpen(true)
        return
      }
      const delta = e.key === 'ArrowDown' ? 1 : -1
      setActive((i) => (i + delta + options.length) % options.length)
    } else if ((e.key === 'Enter' || e.key === ' ') && open) {
      e.preventDefault()
      choose(options[active].id)
    }
  }

  return (
    <div className="relative z-30" ref={wrapRef} onKeyDown={onKeyDown}>
      <FieldLabel accent={accent}>{label}</FieldLabel>
      <div className="relative">
        <button
          ref={buttonRef}
          type="button"
          onClick={() => {
            setActive(selectedIndex)
            setOpen((v) => !v)
          }}
          aria-haspopup="listbox"
          aria-expanded={open}
          aria-label={`${label}: ${selected.name}`}
          className={`input flex h-14 cursor-pointer w-full items-center justify-between gap-3 rounded-2xl border px-4 text-base font-semibold text-white transition-all hover:opacity-90 focus:outline-none focus:ring-2 ${ring} ${selected.tint}`}
        >
          <span className="flex items-center gap-3 truncate">
            <selected.icon className={`text-xl ${selected.text}`} aria-hidden="true" />
            <span className={selected.text}>{selected.name}</span>
          </span>
          <span className={`shrink-0 text-xs ${arrow}`} aria-hidden="true">
            {open ? '▲' : '▼'}
          </span>
        </button>

        {open && (
          <div
            role="listbox"
            aria-label={label}
            className="absolute left-0 right-0 z-50 mt-2 max-h-[60vh] overflow-y-auto rounded-2xl border border-white/15 bg-slate-950/95 shadow-2xl backdrop-blur-xl"
          >
            {options.map((o, i) => (
              <button
                key={o.id}
                type="button"
                role="option"
                tabIndex={-1}
                aria-selected={o.id === value}
                onMouseEnter={() => setActive(i)}
                onClick={() => choose(o.id)}
                className={`flex w-full cursor-pointer items-center gap-3 px-4 py-3 text-left text-sm transition-colors md:text-[15px] ${
                  o.id === value ? `${o.tint} ${o.text}` : i === active ? 'bg-white/10 text-white' : 'text-slate-200 hover:bg-white/8'
                }`}
              >
                <o.icon className={`text-xl ${o.id === value ? '' : 'opacity-70'}`} aria-hidden="true" />
                <span className="font-semibold">{o.name}</span>
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
