import { LocalDateTime, TimeAgo } from '@/components/LocalTime'
import { createFileRoute, Link, notFound } from '@tanstack/react-router'
import { FaArrowLeft, FaCheckCircle, FaClock, FaExternalLinkAlt, FaGlobeAmericas, FaHistory, FaHeartbeat } from 'react-icons/fa'
import { BarList, LineChart, pivotDays, StackedBarChart } from '@/components/admin/charts'
import { ACCENT, STATUS_SERIES } from '@/components/admin/palette'
import { hasToolPage } from '@/components/admin/tool-pages'
import { Card, Empty, fmtMs, StatTile, StatusBadge } from '@/components/admin/ui'
import { PageSkeleton } from '@/components/admin/PageSkeleton'
import { countryFlag, countryName, formatLocation } from '@jgb/core/geo-format'
import { getDomainDetail } from '@/server/admin.functions'
import { toolBySlug } from '@/tools'

export const Route = createFileRoute('/admin/tools/$tool/domains/$domain')({
  beforeLoad: ({ params }) => {
    const tool = toolBySlug(params.tool)
    if (!tool || !hasToolPage(tool, 'domains')) throw notFound()
  },
  loader: ({ params }) => getDomainDetail({ data: { domain: params.domain } }),
  component: DomainDetailPage,
  pendingComponent: PageSkeleton,
})

function DomainDetailPage() {
  const d = Route.useLoaderData()
  const { tool: slug } = Route.useParams()
  const s = d.stats
  const chart = pivotDays(
    d.daily,
    90,
    d.today,
    (r) => r.status,
    (r) => r.n,
  )
  const lookups = d.countries.reduce((n, c) => n + c.lookups, 0)

  return (
    <>
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <Link
            to="/admin/tools/$tool/domains"
            params={{ tool: slug }}
            aria-label="Back to domains"
            className="flex h-8 w-8 items-center justify-center rounded-lg border border-white/10 text-slate-300 hover:bg-white/10 hover:text-white"
          >
            <FaArrowLeft className="text-xs" aria-hidden="true" />
          </Link>
          <h2 className="truncate font-mono text-xl font-bold text-white">{d.domain}</h2>
          {s && <StatusBadge status={s.lastStatus} />}
        </div>
        <div className="flex items-center gap-4 text-sm">
          <Link
            to="/admin/tools/$tool/lookups"
            params={{ tool: slug }}
            search={{ q: d.domain }}
            className="font-semibold text-sky-300 hover:underline"
          >
            All lookups →
          </Link>
          <a
            href={`https://${d.domain}`}
            target="_blank"
            rel="noreferrer noopener"
            className="inline-flex items-center gap-1.5 font-semibold text-sky-300 hover:underline"
          >
            Visit <FaExternalLinkAlt className="text-[10px]" aria-hidden="true" />
          </a>
        </div>
      </div>

      {!s && d.recent.length === 0 ? (
        <Card>
          <Empty>No checks recorded for this domain.</Empty>
        </Card>
      ) : (
        <>
          <div className="mb-6 grid grid-cols-2 gap-4 lg:grid-cols-4">
            <StatTile label="Total checks" icon={FaCheckCircle} color={ACCENT} value={s?.checks ?? d.recent.length} />
            <StatTile
              label="Uptime"
              icon={FaHeartbeat}
              color={(s?.upPercent ?? 0) >= 99 ? '#0ca30c' : '#fab219'}
              value={s?.upPercent ?? 0}
              format={(n) => (s ? `${n}%` : '—')}
            />
            <StatTile
              label="Last response"
              icon={FaClock}
              color={ACCENT}
              value={s?.lastResponseMs ?? 0}
              format={(n) => (s?.lastResponseMs != null ? fmtMs(n) : '—')}
            />
            <div className="rounded-2xl border border-white/10 bg-slate-900/80 p-5">
              <div className="text-xs font-semibold uppercase tracking-wider text-slate-300">Timeline</div>
              <dl className="mt-3 space-y-1.5 text-sm">
                <div className="flex justify-between gap-2">
                  <dt className="text-slate-400">First seen</dt>
                  <dd className="text-slate-100">
                    <TimeAgo iso={d.firstSeen} />
                  </dd>
                </div>
                <div className="flex justify-between gap-2">
                  <dt className="text-slate-400">Last checked</dt>
                  <dd className="text-slate-100">
                    <TimeAgo iso={s?.lastCheckedAt ?? null} />
                  </dd>
                </div>
                <div className="flex justify-between gap-2">
                  <dt className="text-slate-400">Last down</dt>
                  <dd className="text-slate-100">{s?.lastDownAt ? <TimeAgo iso={s.lastDownAt} /> : 'Never'}</dd>
                </div>
              </dl>
            </div>
          </div>

          <Card title="Checks per day, by result (90 days)" className="mb-6">
            <StackedBarChart series={STATUS_SERIES} data={chart} unit="checks" emptyText="No checks in the last 90 days." />
          </Card>

          <div className="mb-6 grid gap-4 lg:grid-cols-[2fr_1fr]">
            <Card title="Average response time" icon={FaClock}>
              <LineChart
                data={d.responseDaily.map((r) => ({ day: r.day, value: r.avgMs }))}
                color={ACCENT}
                format={fmtMs}
                emptyText="No successful responses recorded."
              />
            </Card>
            <Card title={`Looked up from · ${lookups.toLocaleString('en-US')}`} icon={FaGlobeAmericas}>
              <BarList
                color={ACCENT}
                empty="No lookups yet."
                items={d.countries.map((c) => ({
                  key: c.country ?? '??',
                  label: (
                    <>
                      <span aria-hidden="true">{countryFlag(c.country)}</span> {countryName(c.country)}
                    </>
                  ),
                  value: c.lookups,
                }))}
              />
            </Card>
          </div>

          <Card title="Recent checks" icon={FaHistory} flush>
            <ul className="divide-y divide-white/5">
              {d.recent.map((r) => (
                <li key={r.id} className="flex flex-wrap items-center gap-x-4 gap-y-1 px-5 py-2.5 text-sm">
                  <StatusBadge status={r.status} />
                  <span className="w-12 tabular-nums text-slate-200">{r.httpStatus ?? '—'}</span>
                  <span className="w-16 tabular-nums text-slate-300">{fmtMs(r.responseMs)}</span>
                  <span className="min-w-0 flex-1 truncate text-slate-300">
                    <span aria-hidden="true">{countryFlag(r.country)}</span> {formatLocation(r.country, r.region)}
                  </span>
                  {r.error && <span className="w-full truncate text-xs text-rose-200 sm:w-auto sm:max-w-xs">{r.error}</span>}
                  <span className="text-slate-400" title={r.checkedAt}>
                    <LocalDateTime iso={r.checkedAt} />
                  </span>
                </li>
              ))}
            </ul>
          </Card>
        </>
      )}
    </>
  )
}
