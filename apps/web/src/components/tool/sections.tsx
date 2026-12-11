import type { ReactNode } from 'react'
import type { IconType } from 'react-icons'
import { FaHistory, FaLightbulb } from 'react-icons/fa'
import type { Guide } from '@jgb/core/tool-guides'
import { useT } from '@/lib/i18n'

/** Sections reused across tool pages. `accent` is the tool's text color class (tool.theme.accent). */

export type FaqItem = { q: string; a: ReactNode }

/** Collapsible questions and answers. */
export function Faq({ items, accent, title = 'Common questions' }: { items: FaqItem[]; accent: string; title?: string }) {
  return (
    <section aria-labelledby="faq-heading" className="mx-auto mt-10 max-w-2xl">
      <h2 id="faq-heading" className="mb-6 text-center text-xs font-bold uppercase tracking-[0.2em] text-slate-300">
        {title}
      </h2>
      <div className="space-y-3">
        {items.map((item) => (
          <details
            key={item.q}
            className="group overflow-hidden rounded-2xl border border-white/10 bg-white/8 transition-colors hover:bg-white/12"
          >
            <summary className="flex cursor-pointer list-none select-none items-center justify-between gap-4 p-4 font-medium text-slate-200 md:p-5">
              {item.q}
              <span
                className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-white/8 transition-transform duration-300 group-open:rotate-180 ${accent}`}
                aria-hidden="true"
              >
                ▼
              </span>
            </summary>
            <div className="px-5 pb-5 text-sm leading-relaxed text-slate-300">{item.a}</div>
          </details>
        ))}
      </div>
    </section>
  )
}

export type Feature = { icon: IconType; label: string; desc: string }

/** Row of short selling points under a tool. */
export function FeatureGrid({ items, accent }: { items: Feature[]; accent: string }) {
  return (
    <ul className="mt-8 flex flex-wrap gap-3 md:grid md:grid-cols-3 md:gap-4">
      {items.map((f) => (
        <li
          key={f.label}
          className="min-w-[100px] flex-1 rounded-2xl border border-white/10 bg-white/8 p-4 text-center backdrop-blur-sm transition-colors hover:bg-white/12"
        >
          <f.icon className={`mx-auto mb-2 text-xl drop-shadow-sm ${accent}`} aria-hidden="true" />
          <div className="mb-0.5 text-sm font-bold text-white">{f.label}</div>
          <div className="text-xs font-medium text-slate-300">{f.desc}</div>
        </li>
      ))}
    </ul>
  )
}

/**
 * "Recent" side panel (right column on desktop, below the tool on phones). Shows a dashed hint on
 * desktop while empty so the layout doesn't jump when the first item arrives.
 */
export function RecentPanel({
  label,
  title = 'Recent',
  emptyHint,
  count,
  onClear,
  accent,
  className = '',
  children,
}: {
  /** Accessible name of the panel, e.g. "Recent checks". */
  label: string
  title?: string
  emptyHint: string
  count: number
  onClear: () => void
  accent: string
  className?: string
  children: ReactNode
}) {
  return (
    <aside aria-label={label} className={`mt-8 lg:sticky lg:top-24 lg:mt-0 lg:self-start ${className}`}>
      {count === 0 ? (
        <div className="hidden rounded-2xl border border-dashed border-white/15 p-6 text-center lg:block">
          <FaHistory className={`mx-auto mb-3 text-xl opacity-80 ${accent}`} aria-hidden="true" />
          <p className="text-sm font-semibold text-slate-200">{label}</p>
          <p className="mt-1 text-sm text-slate-400">{emptyHint}</p>
        </div>
      ) : (
        <div>
          <div className="mb-3 flex items-center justify-between px-1">
            <h2 className="flex items-center gap-2 text-xs font-bold uppercase tracking-[0.2em] text-slate-300">
              <FaHistory className={`opacity-80 ${accent}`} aria-hidden="true" /> {title}
            </h2>
            <button type="button" onClick={onClear} className="text-xs text-slate-400 transition-colors hover:text-slate-200">
              Clear
            </button>
          </div>
          {children}
        </div>
      )}
    </aside>
  )
}

/** Small uppercase field label in the tool's accent color. */
export function FieldLabel({ htmlFor, accent, children }: { htmlFor?: string; accent: string; children: ReactNode }) {
  return (
    <label htmlFor={htmlFor} className={`mb-2 block pl-1 text-xs font-bold uppercase tracking-widest ${accent}`}>
      {children}
    </label>
  )
}

export function HowToUse({ guide, accent }: { guide: Guide; accent: string }) {
  return (
    <section aria-labelledby="how-to-use">
      <h2 id="how-to-use" className="mb-6 scroll-mt-28 text-center text-xs font-bold uppercase tracking-[0.2em] text-slate-300">
        How to use it
      </h2>
      <GuideSteps guide={guide} accent={accent} />
    </section>
  )
}

/** The steps and tips of a guide, without a heading (the tool page and /guides add their own). */
export function GuideSteps({ guide, accent }: { guide: Guide; accent: string }) {
  const t = useT()
  return (
    <>
      <ol className="grid gap-3 sm:grid-cols-2">
        {guide.steps.map((step, i) => (
          <li key={step.title} className="flex gap-4 rounded-2xl border border-white/10 bg-white/8 p-4 md:p-5">
            <span
              className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-white/10 text-sm font-black ${accent}`}
              aria-hidden="true"
            >
              {i + 1}
            </span>
            <div>
              <h3 className="font-bold text-white">{step.title}</h3>
              <p className="mt-1 text-sm leading-relaxed text-slate-300">{step.text}</p>
            </div>
          </li>
        ))}
      </ol>
      {guide.tips.length > 0 && (
        <ul className="mt-4 space-y-2 rounded-2xl border border-white/10 bg-black/20 p-4 md:p-5" aria-label={t('site.guides.tips')}>
          {guide.tips.map((tip) => (
            <li key={tip} className="flex gap-3 text-sm leading-relaxed text-slate-300">
              <FaLightbulb className={`mt-0.5 shrink-0 ${accent}`} aria-hidden="true" />
              <span>{tip}</span>
            </li>
          ))}
        </ul>
      )}
    </>
  )
}
