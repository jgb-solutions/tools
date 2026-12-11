import { LocalDateTime, TimeAgo } from '@/components/LocalTime'
import { createFileRoute, Link, notFound, useNavigate } from '@tanstack/react-router'
import { useEffect, useState } from 'react'
import { FaDownload, FaSearch } from 'react-icons/fa'
import { hasToolPage } from '@/components/admin/tool-pages'
import { Card, Empty, fmtMs, StatusBadge } from '@/components/admin/ui'
import { PageSkeleton } from '@/components/admin/PageSkeleton'
import { countryFlag, countryName, formatLocation } from '@jgb/core/geo-format'
import { exportLookups, getLookups } from '@/server/admin.functions'
import { parseLookupFilters, type LookupFilters } from '@/lib/admin-filters'
import { toolBySlug } from '@/tools'

type Search = Partial<Omit<LookupFilters, 'page' | 'days' | 'status'>> & { page?: number; days?: number; status?: string }

export const Route = createFileRoute('/admin/tools/$tool/lookups')({
  beforeLoad: ({ params }) => {
    const tool = toolBySlug(params.tool)
    if (!tool || !hasToolPage(tool, 'lookups')) throw notFound()
  },
  validateSearch: (search: Record<string, unknown>): Search => {
    const f = parseLookupFilters(search)
    return {
      ...(f.page > 1 && { page: f.page }),
      ...(f.q && { q: f.q }),
      ...(f.country && { country: f.country }),
      ...(f.status && { status: f.status }),
      ...(f.days && { days: f.days }),
    }
  },
  loaderDeps: ({ search }) => parseLookupFilters(search),
  loader: ({ deps }) => getLookups({ data: deps }),
  component: LookupsPage,
  pendingComponent: PageSkeleton,
})

const PERIODS = [
  { value: 0, label: 'All time' },
  { value: 1, label: 'Last 24 hours' },
  { value: 7, label: 'Last 7 days' },
  { value: 30, label: 'Last 30 days' },
  { value: 90, label: 'Last 90 days' },
]

const fieldClass = 'select w-full bg-slate-950 border-white/15 text-white'
const labelClass = 'text-xs font-semibold uppercase tracking-wider text-slate-300'

function LookupsPage() {
  const data = Route.useLoaderData()
  const { tool: slug } = Route.useParams()
  const navigate = useNavigate({ from: Route.fullPath })
  const [q, setQ] = useState(data.filters.q)
  const [exporting, setExporting] = useState(false)
  const { page } = data.filters
  const pages = Math.max(1, Math.ceil(data.total / data.pageSize))
  const filtered = Boolean(data.filters.q || data.filters.country || data.filters.status || data.filters.days)

  // Debounced search: update the URL 300ms after typing stops.
  useEffect(() => {
    if (q.trim().toLowerCase() === data.filters.q) return
    const t = setTimeout(() => navigate({ search: (prev) => ({ ...prev, q: q.trim() || undefined, page: undefined }) }), 300)
    return () => clearTimeout(t)
  }, [q, data.filters.q, navigate])

  const setFilter = (key: 'country' | 'status' | 'days', value: string | number) =>
    navigate({ search: (prev) => ({ ...prev, [key]: value || undefined, page: undefined }) })
  const goTo = (p: number) => navigate({ search: (prev) => ({ ...prev, page: p > 1 ? p : undefined }) })

  const download = async () => {
    setExporting(true)
    try {
      const { csv, truncated } = await exportLookups({ data: { ...data.filters, page: 1 } })
      const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }))
      const a = Object.assign(document.createElement('a'), { href: url, download: `lookups-${new Date().toISOString().slice(0, 10)}.csv` })
      a.click()
      URL.revokeObjectURL(url)
      if (truncated) alert('Export limited to the newest 10,000 rows. Narrow the filters to get the rest.')
    } finally {
      setExporting(false)
    }
  }

  const first = data.total === 0 ? 0 : (page - 1) * data.pageSize + 1
  const last = Math.min(page * data.pageSize, data.total)

  return (
    <Card
      flush
      title={`${data.total.toLocaleString('en-US')} ${data.total === 1 ? 'lookup' : 'lookups'}${filtered ? ' matching' : ''}`}
      action={
        <button
          type="button"
          onClick={download}
          disabled={exporting || data.total === 0}
          className="btn btn-sm border border-white/15 bg-transparent text-slate-100 hover:bg-white/10"
        >
          <FaDownload className="text-xs" aria-hidden="true" /> {exporting ? 'Exporting…' : 'Export CSV'}
        </button>
      }
    >
      {/* Filters — one row above the table */}
      <div className="grid gap-3 border-b border-white/5 p-5 sm:grid-cols-2 lg:grid-cols-[2fr_1fr_1fr_1fr]">
        <label className="space-y-1">
          <span className={labelClass}>Domain</span>
          <span className="relative block">
            <FaSearch className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-xs text-slate-400" aria-hidden="true" />
            <input
              type="search"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Search domains…"
              className="input w-full bg-slate-950 border-white/15 pl-8 text-white placeholder:text-slate-400"
            />
          </span>
        </label>
        <label className="space-y-1">
          <span className={labelClass}>Result</span>
          <select value={data.filters.status} onChange={(e) => setFilter('status', e.target.value)} className={fieldClass}>
            <option value="">Any result</option>
            <option value="up">● Up</option>
            <option value="down">▲ Down (5xx)</option>
            <option value="unreachable">✕ Unreachable</option>
          </select>
        </label>
        <label className="space-y-1">
          <span className={labelClass}>Location</span>
          <select value={data.filters.country} onChange={(e) => setFilter('country', e.target.value)} className={fieldClass}>
            <option value="">All locations</option>
            {data.countries.map((c) => (
              <option key={c.country ?? '??'} value={c.country ?? '??'}>
                {c.country ? `${countryFlag(c.country)} ${countryName(c.country)}` : 'Unknown'} ({c.lookups})
              </option>
            ))}
          </select>
        </label>
        <label className="space-y-1">
          <span className={labelClass}>Period</span>
          <select value={data.filters.days} onChange={(e) => setFilter('days', Number(e.target.value))} className={fieldClass}>
            {PERIODS.map((p) => (
              <option key={p.value} value={p.value}>
                {p.label}
              </option>
            ))}
          </select>
        </label>
        {filtered && (
          <button
            type="button"
            onClick={() => {
              setQ('')
              navigate({ search: {} })
            }}
            className="justify-self-start text-xs font-semibold text-sky-300 hover:underline sm:col-span-2 lg:col-span-4"
          >
            Clear all filters
          </button>
        )}
      </div>

      {data.rows.length === 0 ? (
        <Empty icon={FaSearch}>{filtered ? 'No lookups match these filters.' : 'No lookups yet.'}</Empty>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="text-left text-xs uppercase tracking-wider text-slate-300">
              <tr className="border-b border-white/10">
                <th className="px-5 py-2.5 font-semibold">When</th>
                <th className="px-3 py-2.5 font-semibold">Domain</th>
                <th className="px-3 py-2.5 font-semibold">Result</th>
                <th className="px-3 py-2.5 text-right font-semibold">HTTP</th>
                <th className="px-3 py-2.5 text-right font-semibold">Time</th>
                <th className="px-5 py-2.5 font-semibold">Location</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5 text-slate-100">
              {data.rows.map((r) => (
                <tr key={r.id} className="hover:bg-white/[0.03]">
                  <td className="whitespace-nowrap px-5 py-2.5 text-slate-200" title={r.checkedAt}>
                    <LocalDateTime iso={r.checkedAt} />{' '}
                    <span className="text-slate-400">
                      · <TimeAgo iso={r.checkedAt} />
                    </span>
                  </td>
                  <td className="px-3 py-2.5">
                    <Link
                      to="/admin/tools/$tool/domains/$domain"
                      params={{ tool: slug, domain: r.domain }}
                      className="font-mono hover:underline"
                    >
                      {r.domain}
                    </Link>
                  </td>
                  <td className="px-3 py-2.5" title={r.error ?? undefined}>
                    <StatusBadge status={r.status} />
                  </td>
                  <td className="px-3 py-2.5 text-right tabular-nums">{r.httpStatus ?? '—'}</td>
                  <td className="px-3 py-2.5 text-right tabular-nums text-slate-300">{fmtMs(r.responseMs)}</td>
                  <td className="whitespace-nowrap px-5 py-2.5">
                    <span aria-hidden="true">{countryFlag(r.country)}</span> {formatLocation(r.country, r.region)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-white/5 px-5 py-3 text-sm text-slate-300">
        <span className="tabular-nums">
          {first.toLocaleString('en-US')}–{last.toLocaleString('en-US')} of {data.total.toLocaleString('en-US')}
        </span>
        <div className="flex items-center gap-2">
          <span className="text-xs text-slate-400 tabular-nums">
            Page {page} of {pages}
          </span>
          <button
            type="button"
            disabled={page <= 1}
            onClick={() => goTo(page - 1)}
            className="btn btn-sm border border-white/15 bg-transparent text-slate-100 hover:bg-white/10 disabled:opacity-40"
          >
            ← Newer
          </button>
          <button
            type="button"
            disabled={page >= pages}
            onClick={() => goTo(page + 1)}
            className="btn btn-sm border border-white/15 bg-transparent text-slate-100 hover:bg-white/10 disabled:opacity-40"
          >
            Older →
          </button>
        </div>
      </div>
    </Card>
  )
}
