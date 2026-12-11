import { TimeAgo } from '@/components/LocalTime'
import { createFileRoute, Link, notFound, useRouter } from '@tanstack/react-router'
import { useState } from 'react'
import { FaExclamationTriangle, FaHistory, FaServer } from 'react-icons/fa'
import { hasToolPage } from '@/components/admin/tool-pages'
import { Card, Empty, fmtMs, StatusBadge } from '@/components/admin/ui'
import { PageSkeleton } from '@/components/admin/PageSkeleton'
import { countryFlag, formatLocation } from '@jgb/core/geo-format'
import { getIsItDownData, resetDomainStats } from '@/server/admin.functions'
import type { DomainRow } from '@/server/admin/data'
import { toolBySlug } from '@/tools'

export const Route = createFileRoute('/admin/tools/$tool/domains/')({
  beforeLoad: ({ params }) => {
    const tool = toolBySlug(params.tool)
    if (!tool || !hasToolPage(tool, 'domains')) throw notFound()
  },
  loader: () => getIsItDownData(),
  component: DomainsPage,
  pendingComponent: PageSkeleton,
})

function UpBar({ percent }: { percent: number }) {
  const color = percent >= 99 ? '#0ca30c' : percent >= 90 ? '#fab219' : '#d03b3b'
  return (
    <span className="flex items-center justify-end gap-2">
      <span className="hidden h-1.5 w-16 overflow-hidden rounded-full bg-white/10 sm:block" aria-hidden="true">
        <span className="block h-full rounded-full" style={{ width: `${percent}%`, background: color }} />
      </span>
      <span className="w-10 text-right tabular-nums">{percent}%</span>
    </span>
  )
}

function DomainTable({
  rows,
  slug,
  onReset,
  busy,
  empty,
}: {
  rows: DomainRow[]
  slug: string
  onReset: (d: string) => void
  busy: string | null
  empty: string
}) {
  if (rows.length === 0) return <Empty icon={FaServer}>{empty}</Empty>
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-sm">
        <thead className="text-left text-xs uppercase tracking-wider text-slate-300">
          <tr className="border-b border-white/10">
            <th className="px-5 py-2.5 font-semibold">Domain</th>
            <th className="px-3 py-2.5 text-right font-semibold">Checks</th>
            <th className="px-3 py-2.5 text-right font-semibold">Uptime</th>
            <th className="px-3 py-2.5 font-semibold">Last result</th>
            <th className="px-3 py-2.5 text-right font-semibold">Response</th>
            <th className="px-3 py-2.5 font-semibold">Last checked</th>
            <th className="px-3 py-2.5 font-semibold">Last down</th>
            <th className="px-5 py-2.5" />
          </tr>
        </thead>
        <tbody className="divide-y divide-white/5 text-slate-100">
          {rows.map((r) => (
            <tr key={r.domain} className="hover:bg-white/[0.03]">
              <td className="px-5 py-2.5">
                <Link
                  to="/admin/tools/$tool/domains/$domain"
                  params={{ tool: slug, domain: r.domain }}
                  className="font-mono hover:underline"
                >
                  {r.domain}
                </Link>
              </td>
              <td className="px-3 py-2.5 text-right tabular-nums">{r.checks.toLocaleString('en-US')}</td>
              <td className="px-3 py-2.5">
                <UpBar percent={r.upPercent} />
              </td>
              <td className="px-3 py-2.5">
                <StatusBadge status={r.lastStatus} />
              </td>
              <td className="px-3 py-2.5 text-right tabular-nums">{r.lastResponseMs != null ? fmtMs(r.lastResponseMs) : '—'}</td>
              <td className="px-3 py-2.5 text-slate-300">
                <TimeAgo iso={r.lastCheckedAt} />
              </td>
              <td className="px-3 py-2.5 text-slate-300">
                <TimeAgo iso={r.lastDownAt} />
              </td>
              <td className="px-5 py-2.5 text-right">
                <button
                  type="button"
                  disabled={busy === r.domain}
                  onClick={() => onReset(r.domain)}
                  className="text-xs font-semibold text-slate-300 hover:text-rose-300"
                >
                  {busy === r.domain ? 'Resetting…' : 'Reset'}
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

function DomainsPage() {
  const data = Route.useLoaderData()
  const { tool: slug } = Route.useParams()
  const router = useRouter()
  const [busy, setBusy] = useState<string | null>(null)

  const onReset = async (domain: string) => {
    if (!confirm(`Reset all stats for ${domain}? Check history is kept.`)) return
    setBusy(domain)
    try {
      await resetDomainStats({ data: { domain } })
      await router.invalidate()
    } finally {
      setBusy(null)
    }
  }

  return (
    <div className="space-y-4">
      <p className="text-sm text-slate-300">
        {data.checks24h.toLocaleString('en-US')} {data.checks24h === 1 ? 'check' : 'checks'} in the last 24 hours. Click a domain for its
        full history.
      </p>
      <Card title="Recently down" icon={FaExclamationTriangle} flush>
        <DomainTable rows={data.recentlyDown} slug={slug} onReset={onReset} busy={busy} empty="No checked site has been down yet." />
      </Card>
      <Card title="Most-checked domains" icon={FaServer} flush>
        <DomainTable rows={data.topDomains} slug={slug} onReset={onReset} busy={busy} empty="No domains checked yet." />
      </Card>
      <Card
        title="Latest checks"
        icon={FaHistory}
        flush
        action={
          <Link to="/admin/tools/$tool/lookups" params={{ tool: slug }} className="text-xs font-semibold text-sky-300 hover:underline">
            All lookups →
          </Link>
        }
      >
        {data.recentChecks.length === 0 ? (
          <Empty>No checks yet.</Empty>
        ) : (
          <ul className="divide-y divide-white/5">
            {data.recentChecks.map((c) => (
              <li key={c.id} className="flex items-center gap-3 px-5 py-2.5 text-sm">
                <StatusBadge status={c.status} />
                <Link
                  to="/admin/tools/$tool/domains/$domain"
                  params={{ tool: slug, domain: c.domain }}
                  className="flex-1 truncate font-mono text-slate-100 hover:underline"
                >
                  {c.domain}
                </Link>
                <span className="hidden w-40 truncate text-slate-300 sm:block">
                  <span aria-hidden="true">{countryFlag(c.country)}</span> {formatLocation(c.country, c.region)}
                </span>
                <span className="w-16 text-right tabular-nums text-slate-300">{fmtMs(c.responseMs)}</span>
                <span className="w-20 text-right text-slate-400">
                  <TimeAgo iso={c.checkedAt} />
                </span>
              </li>
            ))}
          </ul>
        )}
      </Card>
    </div>
  )
}
