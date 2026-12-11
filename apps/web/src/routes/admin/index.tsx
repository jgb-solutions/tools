import { TimeAgo } from '@/components/LocalTime'
import { createFileRoute, Link } from '@tanstack/react-router'
import { FaBolt, FaChartPie, FaCheckCircle, FaCommentDots, FaCopy, FaGlobeAmericas, FaHistory, FaServer, FaUsers } from 'react-icons/fa'
import { BarList, StackedBarChart, pivotDays } from '@/components/admin/charts'
import { ACCENT, TOOL_COLORS } from '@/components/admin/palette'
import { validateRangeSearch } from '@/components/admin/range'
import { Card, Empty, PageTitle, RangePicker, StatTile, StatusBadge } from '@/components/admin/ui'
import { PageSkeleton } from '@/components/admin/PageSkeleton'
import { countryFlag, countryName, formatLocation } from '@jgb/core/geo-format'
import { getOverview } from '@/server/admin.functions'
import { TOOLS } from '@/tools'

export const Route = createFileRoute('/admin/')({
  validateSearch: validateRangeSearch,
  loaderDeps: ({ search }) => ({ days: search.days ?? 30 }),
  loader: ({ deps }) => getOverview({ data: { days: deps.days } }),
  component: Overview,
  pendingComponent: PageSkeleton,
})

const KPI_ICONS = { uses: FaBolt, checks: FaCheckCircle, chats: FaCommentDots, copies: FaCopy } as const
const KPI_COLORS: Record<string, string> = {
  uses: ACCENT,
  checks: TOOL_COLORS['is-it-down'],
  chats: TOOL_COLORS.text,
  copies: TOOL_COLORS.text,
}

const TOOL_SERIES = TOOLS.map((t) => ({ key: t.id, label: t.name, color: TOOL_COLORS[t.id] }))
const IS_IT_DOWN = TOOLS.find((t) => t.id === 'is-it-down')!

function Overview() {
  const data = Route.useLoaderData()
  const chart = pivotDays(
    data.daily,
    data.days,
    data.today,
    (r) => r.tool,
    (r) => r.uses,
  )
  const usesByTool = Object.fromEntries(TOOLS.map((t) => [t.id, data.daily.filter((d) => d.tool === t.id).reduce((s, d) => s + d.uses, 0)]))

  return (
    <>
      <PageTitle
        title="Overview"
        subtitle={`Last ${data.days} days, compared with the ${data.days} days before.`}
        icon={FaChartPie}
        actions={<RangePicker days={data.days} />}
      />

      <div className="mb-6 grid grid-cols-2 gap-4 lg:grid-cols-4">
        {data.kpis.map((k) => (
          <StatTile
            key={k.key}
            label={k.label}
            value={k.value}
            previous={k.previous}
            trend={k.trend}
            icon={KPI_ICONS[k.key as keyof typeof KPI_ICONS]}
            color={KPI_COLORS[k.key]}
          />
        ))}
      </div>

      <div className="mb-6 grid gap-4 xl:grid-cols-[2fr_1fr]">
        <Card title="Tool uses per day">
          <StackedBarChart series={TOOL_SERIES} data={chart} emptyText="No tool usage in this period yet." />
        </Card>

        <Card title="Tools" icon={FaBolt} flush>
          <ul className="divide-y divide-white/5">
            {TOOLS.map((t) => (
              <li key={t.slug}>
                <Link
                  to="/admin/tools/$tool/usage"
                  params={{ tool: t.slug }}
                  search={{ days: data.days }}
                  className="flex items-center gap-3 px-5 py-4 hover:bg-white/[0.03]"
                >
                  <span
                    className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-white"
                    style={{ background: `linear-gradient(135deg, ${TOOL_COLORS[t.id]}, ${TOOL_COLORS[t.id]}99)` }}
                  >
                    <t.icon aria-hidden="true" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block font-semibold text-white">{t.name}</span>
                    <span className="block text-xs text-slate-400">View usage →</span>
                  </span>
                  <span className="text-right">
                    <span className="block text-xl font-bold tabular-nums text-white">{usesByTool[t.id].toLocaleString('en-US')}</span>
                    <span className="block text-xs text-slate-400">uses</span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
          <div className="grid grid-cols-2 border-t border-white/10">
            <div className="px-5 py-4">
              <div className="flex items-center gap-1.5 text-xs uppercase tracking-wider text-slate-300">
                <FaUsers className="text-slate-400" aria-hidden="true" /> Active devices
              </div>
              <div className="mt-1 text-xl font-bold tabular-nums text-white">{data.devices.active.toLocaleString('en-US')}</div>
            </div>
            <div className="border-l border-white/10 px-5 py-4">
              <div className="text-xs uppercase tracking-wider text-slate-300">All time</div>
              <div className="mt-1 text-xl font-bold tabular-nums text-white">{data.devices.total.toLocaleString('en-US')}</div>
            </div>
          </div>
        </Card>
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <Card
          title="Top domains"
          icon={FaServer}
          action={
            <Link
              to="/admin/tools/$tool/domains"
              params={{ tool: IS_IT_DOWN.slug }}
              className="text-xs font-semibold text-sky-300 hover:underline"
            >
              All →
            </Link>
          }
        >
          <BarList
            color={TOOL_COLORS['is-it-down']}
            empty="No sites checked in this period."
            items={data.topDomains.map((d) => ({
              key: d.domain,
              label: d.domain,
              value: d.checks,
              href: (
                <Link
                  to="/admin/tools/$tool/domains/$domain"
                  params={{ tool: IS_IT_DOWN.slug, domain: d.domain }}
                  className="font-mono hover:underline"
                >
                  {d.domain}
                </Link>
              ),
            }))}
          />
        </Card>

        <Card
          title="Top locations"
          icon={FaGlobeAmericas}
          action={
            <Link to="/admin/locations" search={{ days: data.days }} className="text-xs font-semibold text-sky-300 hover:underline">
              All →
            </Link>
          }
        >
          <BarList
            color={ACCENT}
            empty="No located tool uses yet — location is recorded on the live site."
            items={data.topCountries.map((c) => ({
              key: c.country ?? '??',
              label: (
                <>
                  <span aria-hidden="true">{countryFlag(c.country)}</span> {countryName(c.country)}
                </>
              ),
              value: c.uses,
            }))}
          />
        </Card>

        <Card
          title="Recent lookups"
          icon={FaHistory}
          flush
          action={
            <Link
              to="/admin/tools/$tool/lookups"
              params={{ tool: IS_IT_DOWN.slug }}
              className="text-xs font-semibold text-sky-300 hover:underline"
            >
              All →
            </Link>
          }
        >
          {data.recentLookups.length === 0 ? (
            <Empty icon={FaHistory}>No lookups yet.</Empty>
          ) : (
            <ul className="divide-y divide-white/5">
              {data.recentLookups.map((r) => (
                <li key={r.id} className="px-5 py-2.5">
                  <div className="flex items-center gap-2 text-sm">
                    <StatusBadge status={r.status} />
                    <Link
                      to="/admin/tools/$tool/domains/$domain"
                      params={{ tool: IS_IT_DOWN.slug, domain: r.domain }}
                      className="min-w-0 flex-1 truncate font-mono text-slate-100 hover:underline"
                    >
                      {r.domain}
                    </Link>
                  </div>
                  <div className="mt-0.5 flex justify-between gap-2 text-xs text-slate-400">
                    <span className="truncate">
                      <span aria-hidden="true">{countryFlag(r.country)}</span> {formatLocation(r.country, r.region)}
                    </span>
                    <span className="shrink-0">
                      <TimeAgo iso={r.checkedAt} />
                    </span>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>
    </>
  )
}
