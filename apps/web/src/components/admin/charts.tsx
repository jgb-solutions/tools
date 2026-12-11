import { useMemo, useState, type ReactNode } from 'react'
import { useWidth } from './useWidth'

/**
 * Admin chart kit (hand-rolled SVG, no chart library):
 * - StackedBarChart: daily stacked bars, legend, hover tooltip, table view
 * - LineChart: one series over days, crosshair + tooltip
 * - Sparkline: tiny trend line for stat tiles
 * - BarList: ranked horizontal bars (domains, countries, platforms)
 * Charts measure their container, so axis text stays 11px on phones instead of shrinking.
 */

export type Series = { key: string; label: string; color: string; icon?: string }
export type DayValues = { day: string; values: Record<string, number> }

const DAY_MS = 86400_000
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
/** "Sep 27" for a YYYY-MM-DD day. Locale-free so server and browser render identical text. */
const fmtDay = (iso: string) => `${MONTHS[Number(iso.slice(5, 7)) - 1]} ${Number(iso.slice(8, 10))}`

/** Zero-filled list of the `days` calendar days ending at `today` (UTC). */
function dayRange(days: number, today: string): string[] {
  const end = Date.parse(`${today}T00:00:00Z`)
  return Array.from({ length: days }, (_, i) => new Date(end - (days - 1 - i) * DAY_MS).toISOString().slice(0, 10))
}

/** Pivot rows like { day, key, value } into one zero-filled column per day. */
export function pivotDays<T extends { day: string }>(
  rows: T[],
  days: number,
  today: string,
  key: (r: T) => string,
  value: (r: T) => number,
): DayValues[] {
  const byDay = new Map<string, Record<string, number>>()
  for (const r of rows) {
    const v = byDay.get(r.day) ?? {}
    v[key(r)] = (v[key(r)] ?? 0) + value(r)
    byDay.set(r.day, v)
  }
  return dayRange(days, today).map((day) => ({ day, values: byDay.get(day) ?? {} }))
}

/** Axis maximum from 4, 10, 20, 40, 50, 100, … — always even, so the midline tick is a whole number. */
function niceMax(n: number) {
  if (n <= 4) return 4
  const pow = 10 ** Math.floor(Math.log10(n))
  for (const m of [1, 2, 4, 5, 10]) {
    const candidate = m * pow
    if (candidate >= n && candidate % 2 === 0) return candidate
  }
  return 10 * pow
}

function Legend({ series }: { series: readonly Series[] }) {
  return (
    <ul className="flex flex-wrap gap-x-4 gap-y-1 text-xs font-medium text-slate-200" aria-label="Legend">
      {series.map((s) => (
        <li key={s.key} className="flex items-center gap-1.5">
          <span className="inline-block h-2.5 w-2.5 rounded-sm" style={{ background: s.color }} aria-hidden="true" />
          {s.icon && (
            <span aria-hidden="true" className="text-[10px] text-slate-300">
              {s.icon}
            </span>
          )}
          {s.label}
        </li>
      ))}
    </ul>
  )
}

function Tooltip({ x, width, children }: { x: number; width: number; children: ReactNode }) {
  const flip = x > width * 0.6
  return (
    <div
      className="pointer-events-none absolute top-1 z-10 min-w-44 rounded-lg border border-white/15 bg-slate-950/95 px-3 py-2 text-xs shadow-xl backdrop-blur"
      style={{ left: x, transform: flip ? 'translateX(calc(-100% - 12px))' : 'translateX(12px)' }}
    >
      {children}
    </div>
  )
}

const PAD = { top: 12, right: 8, bottom: 24, left: 36 }
/** Line charts label the axis with units ("500 ms"), so they need a wider gutter. */
const LINE_PAD = { ...PAD, left: 56 }
const H = 220

export function StackedBarChart({
  series,
  data,
  unit = 'uses',
  emptyText = 'No data in this period yet.',
}: {
  series: readonly Series[]
  data: DayValues[]
  unit?: string
  emptyText?: string
}) {
  const [ref, W] = useWidth<HTMLDivElement>()
  const [hover, setHover] = useState<number | null>(null)
  const [showTable, setShowTable] = useState(false)

  const columns = useMemo(() => data.map((d) => ({ ...d, total: series.reduce((s, x) => s + (d.values[x.key] ?? 0), 0) })), [data, series])
  const max = niceMax(Math.max(1, ...columns.map((c) => c.total)))
  const plotW = W - PAD.left - PAD.right
  const plotH = H - PAD.top - PAD.bottom
  const slot = plotW / Math.max(1, columns.length)
  const barW = Math.max(2, Math.min(28, slot * 0.7))
  const y = (v: number) => (v / max) * plotH
  const labelEvery = Math.max(1, Math.ceil(columns.length / Math.max(2, Math.floor(plotW / 64))))
  const empty = columns.every((c) => c.total === 0)

  return (
    <div>
      <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
        <Legend series={series} />
        <button type="button" onClick={() => setShowTable((v) => !v)} className="text-xs font-semibold text-slate-300 hover:text-white">
          {showTable ? 'Show chart' : 'Show table'}
        </button>
      </div>

      {showTable ? (
        <div className="max-h-72 overflow-auto rounded-lg border border-white/10">
          <table className="w-full text-sm">
            <thead className="sticky top-0 bg-slate-800 text-left text-xs uppercase tracking-wider text-slate-300">
              <tr>
                <th className="px-3 py-2">Day</th>
                {series.map((s) => (
                  <th key={s.key} className="px-3 py-2 text-right">
                    {s.label}
                  </th>
                ))}
                <th className="px-3 py-2 text-right">Total</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5 tabular-nums text-slate-100">
              {[...columns].reverse().map((c) => (
                <tr key={c.day}>
                  <td className="px-3 py-1.5">{fmtDay(c.day)}</td>
                  {series.map((s) => (
                    <td key={s.key} className="px-3 py-1.5 text-right">
                      {c.values[s.key] ?? 0}
                    </td>
                  ))}
                  <td className="px-3 py-1.5 text-right font-semibold">{c.total}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div ref={ref} className="relative w-full min-w-0 overflow-hidden">
          <svg width={W} height={H} role="img" aria-label={`Daily ${unit}, ${columns.length} days`} className="block">
            {[0, max / 2, max].map((t) => (
              <g key={t}>
                <line
                  x1={PAD.left}
                  x2={W - PAD.right}
                  y1={PAD.top + plotH - y(t)}
                  y2={PAD.top + plotH - y(t)}
                  stroke="rgba(255,255,255,0.08)"
                />
                <text x={PAD.left - 8} y={PAD.top + plotH - y(t) + 4} textAnchor="end" className="fill-slate-400 text-[11px] tabular-nums">
                  {t}
                </text>
              </g>
            ))}
            {columns.map((c, i) => {
              const cx = PAD.left + slot * i + slot / 2
              const segs = series.filter((s) => (c.values[s.key] ?? 0) > 0)
              let acc = 0
              return (
                <g key={c.day} opacity={hover === null || hover === i ? 1 : 0.45}>
                  {segs.map((s, si) => {
                    const h = y(c.values[s.key] ?? 0)
                    const top = PAD.top + plotH - acc - h
                    acc += h
                    const gap = si > 0 ? 2 : 0 // 2px surface gap between stacked segments
                    return (
                      <rect
                        key={s.key}
                        x={cx - barW / 2}
                        y={top}
                        width={barW}
                        height={Math.max(0, h - gap)}
                        rx={si === segs.length - 1 ? Math.min(4, barW / 2) : 0}
                        fill={s.color}
                      />
                    )
                  })}
                  {i % labelEvery === 0 && (
                    <text x={cx} y={H - 6} textAnchor="middle" className="fill-slate-400 text-[11px]">
                      {fmtDay(c.day)}
                    </text>
                  )}
                  <rect
                    x={PAD.left + slot * i}
                    y={PAD.top}
                    width={slot}
                    height={plotH}
                    fill="transparent"
                    onMouseEnter={() => setHover(i)}
                    onMouseLeave={() => setHover(null)}
                  />
                </g>
              )
            })}
            <line x1={PAD.left} x2={W - PAD.right} y1={PAD.top + plotH} y2={PAD.top + plotH} stroke="rgba(255,255,255,0.25)" />
          </svg>

          {empty && <p className="absolute inset-0 flex items-center justify-center text-sm text-slate-400">{emptyText}</p>}

          {hover !== null && !empty && (
            <Tooltip x={PAD.left + slot * hover + slot / 2} width={W}>
              <div className="mb-1 font-semibold text-white">{fmtDay(columns[hover].day)}</div>
              {series.map((s) => (
                <div key={s.key} className="flex items-center justify-between gap-4 text-slate-200">
                  <span className="flex items-center gap-2">
                    <span className="inline-block h-2 w-2 rounded-sm" style={{ background: s.color }} aria-hidden="true" />
                    {s.label}
                  </span>
                  <span className="tabular-nums">{columns[hover].values[s.key] ?? 0}</span>
                </div>
              ))}
              <div className="mt-1 flex justify-between border-t border-white/10 pt-1 font-semibold text-white">
                <span>Total</span>
                <span className="tabular-nums">{columns[hover].total}</span>
              </div>
            </Tooltip>
          )}
        </div>
      )}
    </div>
  )
}

/** One series over days with a crosshair + tooltip. Null values leave a gap in the line. */
export function LineChart({
  data,
  color,
  format = (v) => String(v),
  emptyText = 'No data in this period yet.',
}: {
  data: { day: string; value: number | null }[]
  color: string
  format?: (v: number) => string
  emptyText?: string
}) {
  const [ref, W] = useWidth<HTMLDivElement>()
  const [hover, setHover] = useState<number | null>(null)
  const PAD = LINE_PAD
  const values = data.map((d) => d.value).filter((v): v is number => v !== null)
  const max = niceMax(Math.max(1, ...values))
  const plotW = W - PAD.left - PAD.right
  const plotH = H - PAD.top - PAD.bottom
  const step = data.length > 1 ? plotW / (data.length - 1) : 0
  const x = (i: number) => PAD.left + step * i
  const y = (v: number) => PAD.top + plotH - (v / max) * plotH
  const labelEvery = Math.max(1, Math.ceil(data.length / Math.max(2, Math.floor(plotW / 64))))

  // Split into segments at nulls so missing days don't draw a misleading line.
  const segments: string[] = []
  let current = ''
  data.forEach((d, i) => {
    if (d.value === null) {
      if (current) segments.push(current)
      current = ''
    } else current += `${current ? 'L' : 'M'}${x(i)},${y(d.value)}`
  })
  if (current) segments.push(current)

  return (
    <div ref={ref} className="relative w-full min-w-0 overflow-hidden">
      <svg
        width={W}
        height={H}
        role="img"
        aria-label="Trend over time"
        className="block"
        onMouseMove={(e) => {
          const rect = e.currentTarget.getBoundingClientRect()
          const i = Math.round((e.clientX - rect.left - PAD.left) / (step || 1))
          setHover(i >= 0 && i < data.length ? i : null)
        }}
        onMouseLeave={() => setHover(null)}
      >
        {[0, max / 2, max].map((t) => (
          <g key={t}>
            <line x1={PAD.left} x2={W - PAD.right} y1={y(t)} y2={y(t)} stroke="rgba(255,255,255,0.08)" />
            <text x={PAD.left - 8} y={y(t) + 4} textAnchor="end" className="fill-slate-400 text-[11px] tabular-nums">
              {format(t)}
            </text>
          </g>
        ))}
        {data.map((d, i) =>
          i % labelEvery === 0 ? (
            <text key={d.day} x={x(i)} y={H - 6} textAnchor="middle" className="fill-slate-400 text-[11px]">
              {fmtDay(d.day)}
            </text>
          ) : null,
        )}
        {segments.map((p) => (
          <path key={p} d={p} fill="none" stroke={color} strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" />
        ))}
        {hover !== null && (
          <line x1={x(hover)} x2={x(hover)} y1={PAD.top} y2={PAD.top + plotH} stroke="rgba(255,255,255,0.25)" strokeDasharray="3 3" />
        )}
        {hover !== null && data[hover]?.value != null && (
          <circle cx={x(hover)} cy={y(data[hover].value!)} r={4.5} fill={color} stroke="#0f172a" strokeWidth={2} />
        )}
        <line x1={PAD.left} x2={W - PAD.right} y1={PAD.top + plotH} y2={PAD.top + plotH} stroke="rgba(255,255,255,0.25)" />
      </svg>
      {values.length === 0 && <p className="absolute inset-0 flex items-center justify-center text-sm text-slate-400">{emptyText}</p>}
      {hover !== null && values.length > 0 && data[hover] && (
        <Tooltip x={x(hover)} width={W}>
          <div className="font-semibold text-white">{fmtDay(data[hover].day)}</div>
          <div className="text-slate-200 tabular-nums">{data[hover].value === null ? 'No data' : format(data[hover].value!)}</div>
        </Tooltip>
      )}
    </div>
  )
}

/** Tiny trend line for stat tiles. Decorative-with-label: the tile's number is the real value. */
export function Sparkline({ values, color, label }: { values: number[]; color: string; label: string }) {
  const w = 120
  const h = 32
  const max = Math.max(1, ...values)
  const step = values.length > 1 ? w / (values.length - 1) : 0
  const pts = values.map((v, i) => `${i * step},${h - 2 - (v / max) * (h - 4)}`).join(' ')
  const area = `0,${h} ${pts} ${w},${h}`
  return (
    <svg viewBox={`0 0 ${w} ${h}`} preserveAspectRatio="none" className="h-8 w-full" role="img" aria-label={label}>
      <polygon points={area} fill={color} opacity={0.12} />
      <polyline points={pts} fill="none" stroke={color} strokeWidth={2} vectorEffect="non-scaling-stroke" strokeLinejoin="round" />
    </svg>
  )
}

/** Ranked horizontal bars with a label, value and optional link per row. */
export function BarList({
  items,
  color,
  empty = 'Nothing yet.',
}: {
  items: { key: string; label: ReactNode; value: number; href?: ReactNode }[]
  color: string
  empty?: string
}) {
  if (items.length === 0) return <p className="py-4 text-center text-sm text-slate-400">{empty}</p>
  const max = Math.max(1, ...items.map((i) => i.value))
  const total = items.reduce((s, i) => s + i.value, 0)
  return (
    <ul className="space-y-2.5">
      {items.map((item) => (
        <li key={item.key}>
          <div className="mb-1 flex items-baseline justify-between gap-3 text-sm">
            <span className="min-w-0 truncate text-slate-100">{item.href ?? item.label}</span>
            <span className="shrink-0 tabular-nums text-slate-200">
              {item.value.toLocaleString('en-US')}{' '}
              <span className="text-xs text-slate-400">{total ? Math.round((item.value / total) * 100) : 0}%</span>
            </span>
          </div>
          <div className="h-1.5 overflow-hidden rounded-full bg-white/10" aria-hidden="true">
            <div className="h-full rounded-full" style={{ width: `${(item.value / max) * 100}%`, background: color }} />
          </div>
        </li>
      ))}
    </ul>
  )
}
