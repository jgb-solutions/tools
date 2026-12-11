import { useNavigate } from '@tanstack/react-router'
import type { ReactNode } from 'react'
import type { IconType } from 'react-icons'
import { FaInbox } from 'react-icons/fa'
import { Sparkline } from './charts'

/** Shared building blocks for the admin panel. Dark, dense, high-contrast. */

export function Card({
  title,
  icon: Icon,
  action,
  children,
  className = '',
  id,
  flush = false,
}: {
  title?: string
  icon?: IconType
  action?: ReactNode
  children: ReactNode
  className?: string
  id?: string
  /** Remove body padding (tables that run edge to edge). */
  flush?: boolean
}) {
  return (
    <section
      id={id}
      className={`min-w-0 scroll-mt-20 rounded-2xl border border-white/10 bg-slate-900/80 shadow-[0_1px_0_rgba(255,255,255,0.04)_inset] ${className}`}
    >
      {(title || action) && (
        <header className="flex items-center justify-between gap-4 border-b border-white/5 px-5 py-3.5">
          {title && (
            <h2 className="flex items-center gap-2 text-sm font-semibold text-slate-100">
              {Icon && <Icon className="text-slate-400" aria-hidden="true" />}
              {title}
            </h2>
          )}
          {action}
        </header>
      )}
      <div className={flush ? '' : 'p-5'}>{children}</div>
    </section>
  )
}

/** Page header: accent icon tile, title, subtitle, actions on the right. */
export function PageTitle({
  title,
  subtitle,
  actions,
  icon: Icon,
  accent = '#3987e5',
  eyebrow,
}: {
  title: string
  subtitle?: string
  actions?: ReactNode
  icon?: IconType
  accent?: string
  eyebrow?: ReactNode
}) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
      <div className="flex items-center gap-4 min-w-0">
        {Icon && (
          <div
            className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border border-white/10 text-xl text-white shadow-lg"
            style={{ background: `linear-gradient(135deg, ${accent}, ${accent}99)`, boxShadow: `0 8px 24px -8px ${accent}80` }}
          >
            <Icon aria-hidden="true" />
          </div>
        )}
        <div className="min-w-0">
          {eyebrow && <div className="mb-0.5 text-xs font-semibold uppercase tracking-wider text-slate-400">{eyebrow}</div>}
          <h1 className="truncate text-2xl font-bold text-white">{title}</h1>
          {subtitle && <p className="mt-1 text-sm text-slate-300">{subtitle}</p>}
        </div>
      </div>
      {actions}
    </div>
  )
}

function Delta({ value, previous, lowerIsBetter = false }: { value: number; previous: number; lowerIsBetter?: boolean }) {
  if (previous === 0) return <span className="text-slate-400">{value > 0 ? 'New this period' : 'No activity'}</span>
  const pct = Math.round(((value - previous) / previous) * 100)
  const up = pct >= 0
  const good = pct === 0 || up !== lowerIsBetter
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full px-1.5 py-0.5 ${good ? 'bg-emerald-500/15 text-emerald-300' : 'bg-rose-500/15 text-rose-300'}`}
    >
      <span aria-hidden="true">{up ? '▲' : '▼'}</span>
      {Math.abs(pct)}%<span className="sr-only">{up ? ' more' : ' less'} than the previous period</span>
    </span>
  )
}

/** KPI tile: label, big number, change vs the previous period, optional trend sparkline. */
export function StatTile({
  label,
  value,
  previous,
  icon: Icon,
  trend,
  color = '#3987e5',
  format = (n: number) => n.toLocaleString('en-US'),
  lowerIsBetter = false,
}: {
  label: string
  value: number
  previous?: number
  icon?: IconType
  trend?: number[]
  color?: string
  format?: (n: number) => string
  /** For metrics like error rate: a decrease is shown as good (green). */
  lowerIsBetter?: boolean
}) {
  return (
    <div className="relative overflow-hidden rounded-2xl border border-white/10 bg-slate-900/80 p-5">
      <div className="flex items-center justify-between gap-2">
        <div className="text-xs font-semibold uppercase tracking-wider text-slate-300">{label}</div>
        {Icon && (
          <span className="flex h-7 w-7 items-center justify-center rounded-lg text-sm" style={{ background: `${color}26`, color }}>
            <Icon aria-hidden="true" />
          </span>
        )}
      </div>
      <div className="mt-2 flex items-baseline gap-2">
        <span className="text-3xl font-bold tabular-nums text-white">{format(value)}</span>
        {previous !== undefined && (
          <span className="text-xs font-semibold">
            <Delta value={value} previous={previous} lowerIsBetter={lowerIsBetter} />
          </span>
        )}
      </div>
      {trend && trend.length > 1 && (
        <div className="mt-3 -mx-1">
          <Sparkline values={trend} color={color} label={`${label} trend`} />
        </div>
      )}
    </div>
  )
}

const RANGE_OPTIONS = [7, 30, 90] as const

/** 7 / 30 / 90-day segmented control, stored in the `?days=` search param. */
export function RangePicker({ days }: { days: number }) {
  const navigate = useNavigate()
  return (
    <div role="group" aria-label="Date range" className="inline-flex rounded-xl border border-white/15 bg-slate-900 p-1">
      {RANGE_OPTIONS.map((d) => (
        <button
          key={d}
          type="button"
          aria-pressed={d === days}
          onClick={() => navigate({ to: '.', search: (prev: Record<string, unknown>) => ({ ...prev, days: d }) })}
          className={`rounded-lg px-3 py-1.5 text-sm font-semibold transition-colors ${
            d === days ? 'bg-white text-slate-950' : 'text-slate-200 hover:bg-white/10'
          }`}
        >
          {d}d
        </button>
      ))}
    </div>
  )
}

export function StatusBadge({ status }: { status: string }) {
  const styles: Record<string, string> = {
    up: 'bg-emerald-500/15 text-emerald-200 border-emerald-400/30',
    down: 'bg-amber-500/15 text-amber-200 border-amber-400/30',
    unreachable: 'bg-rose-500/15 text-rose-200 border-rose-400/30',
  }
  const icon: Record<string, string> = { up: '●', down: '▲', unreachable: '✕' }
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2 py-0.5 text-xs font-semibold ${styles[status] ?? 'border-white/15 text-slate-200'}`}
    >
      <span aria-hidden="true">{icon[status] ?? '•'}</span>
      {status}
    </span>
  )
}

export function Empty({ children, icon: Icon = FaInbox }: { children: ReactNode; icon?: IconType }) {
  return (
    <div className="flex flex-col items-center justify-center gap-2 py-8 text-center">
      <span className="flex h-10 w-10 items-center justify-center rounded-full bg-white/5 text-slate-400">
        <Icon aria-hidden="true" />
      </span>
      <p className="max-w-sm text-sm text-slate-400">{children}</p>
    </div>
  )
}

/** Loading placeholder shown while an admin page's data loads. */
export const fmtMs = (ms: number) => (ms >= 1000 ? `${(ms / 1000).toFixed(1)} s` : `${Math.round(ms)} ms`)
export const fmtPct = (n: number) => `${Math.round(n)}%`
