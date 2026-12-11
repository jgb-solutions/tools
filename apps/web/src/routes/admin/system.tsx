import { FaCog } from 'react-icons/fa'
import { TimeAgo } from '@/components/LocalTime'
import { createFileRoute, useRouter } from '@tanstack/react-router'
import { useState } from 'react'
import { Card, PageTitle } from '@/components/admin/ui'
import { PageSkeleton } from '@/components/admin/PageSkeleton'
import { getSystemInfo, purgeOldData } from '@/server/admin.functions'

export const Route = createFileRoute('/admin/system')({
  loader: () => getSystemInfo(),
  component: SystemPage,
  pendingComponent: PageSkeleton,
})

function PurgeForm({ target, label, help, defaultDays }: { target: 'checks' | 'usage'; label: string; help: string; defaultDays: number }) {
  const router = useRouter()
  const [days, setDays] = useState(defaultDays)
  const [msg, setMsg] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  const run = async () => {
    if (!confirm(`Permanently delete ${label.toLowerCase()} older than ${days} days? This cannot be undone.`)) return
    setBusy(true)
    setMsg(null)
    try {
      const { deleted } = await purgeOldData({ data: { target, olderThanDays: days } })
      setMsg(`Deleted ${deleted.toLocaleString('en-US')} rows.`)
      await router.invalidate()
    } catch (e) {
      setMsg((e as Error).message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="flex flex-wrap items-end gap-3 py-3">
      <div className="flex-1 min-w-48">
        <div className="text-sm font-medium text-slate-100">{label}</div>
        <div className="text-xs text-slate-400">{help}</div>
      </div>
      <label className="flex items-center gap-2 text-sm text-slate-200">
        Older than
        <input
          type="number"
          min={7}
          max={3650}
          value={days}
          onChange={(e) => setDays(Number(e.target.value))}
          className="input input-sm w-20 bg-slate-950 border-white/15 text-white tabular-nums"
        />
        days
      </label>
      <button
        type="button"
        onClick={run}
        disabled={busy || days < 7}
        className="btn btn-sm border border-rose-400/40 bg-rose-500/15 text-rose-100 hover:bg-rose-500/25"
      >
        {busy ? 'Deleting…' : 'Delete'}
      </button>
      {msg && <p className="w-full text-xs text-slate-300">{msg}</p>}
    </div>
  )
}

function SystemPage() {
  const info = Route.useLoaderData()
  const db = info.database

  return (
    <>
      <PageTitle icon={FaCog} title="System" subtitle={`v${info.version} · ${info.runtime}`} />

      <div className="grid md:grid-cols-2 gap-4 mb-4">
        <Card title="Database">
          <div className="flex items-center gap-3">
            <span
              className={`inline-flex items-center gap-2 rounded-full border px-2.5 py-1 text-xs font-semibold ${db.ok ? 'border-emerald-400/30 bg-emerald-500/15 text-emerald-200' : 'border-rose-400/30 bg-rose-500/15 text-rose-200'}`}
            >
              <span aria-hidden="true">{db.ok ? '●' : '✕'}</span> {db.ok ? 'Connected' : 'Unavailable'}
            </span>
            <span className="text-sm text-slate-200">Cloudflare D1</span>
            {db.latencyMs != null && <span className="ml-auto text-sm tabular-nums text-slate-300">{db.latencyMs} ms</span>}
          </div>
          {db.error && <p className="mt-3 break-all font-mono text-xs text-rose-200">{db.error}</p>}
          <dl className="mt-4 grid grid-cols-2 gap-3 text-sm">
            <div>
              <dt className="text-xs uppercase tracking-wider text-slate-300">Oldest check</dt>
              <dd className="mt-0.5 text-slate-100">
                <TimeAgo iso={info.oldestCheck} />
              </dd>
            </div>
            <div>
              <dt className="text-xs uppercase tracking-wider text-slate-300">Usage since</dt>
              <dd className="mt-0.5 text-slate-100">{info.oldestUsageDay ?? '—'}</dd>
            </div>
          </dl>
        </Card>

        <Card title="Tables">
          <table className="w-full text-sm">
            <tbody className="divide-y divide-white/5">
              {info.tables.map((t) => (
                <tr key={t.name}>
                  <td className="py-1.5 font-mono text-slate-200">{t.name}</td>
                  <td className="py-1.5 text-right tabular-nums text-slate-100">{t.rows.toLocaleString('en-US')}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
      </div>

      <Card title="Data retention">
        <div className="divide-y divide-white/5">
          <PurgeForm
            target="checks"
            label="Check history"
            help="Per-device Is It Down history. Domain stats are not affected."
            defaultDays={90}
          />
          <PurgeForm
            target="usage"
            label="Usage counters"
            help="Daily anonymous counts. Deleting shortens the history shown in Overview and Usage."
            defaultDays={365}
          />
        </div>
      </Card>
    </>
  )
}
