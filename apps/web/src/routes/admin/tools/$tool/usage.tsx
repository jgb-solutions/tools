import { createFileRoute, Link } from '@tanstack/react-router'
import type { ReactNode } from 'react'
import {
  FaBolt,
  FaCheckCircle,
  FaClock,
  FaCommentDots,
  FaCopy,
  FaDownload,
  FaExclamationTriangle,
  FaGlobeAmericas,
  FaServer,
  FaStar,
} from 'react-icons/fa'
import { BarList, LineChart, pivotDays, StackedBarChart } from '@/components/admin/charts'
import {
  ACCENT,
  IMAGE_FORMAT_SERIES,
  LOOKUP_SERIES,
  PASSWORD_MODE_SERIES,
  PLATFORM_SERIES,
  PREVIEW_VERDICT_SERIES,
  PROOF_GROUP_SERIES,
  QR_TYPE_SERIES,
  STATUS_SERIES,
  TOOL_COLORS,
  WORD_COPY_SERIES,
  YT_SIZE_SERIES,
} from '@/components/admin/palette'
import { validateRangeSearch } from '@/components/admin/range'
import { Card, fmtMs, fmtPct, RangePicker, StatTile } from '@/components/admin/ui'
import { PageSkeleton } from '@/components/admin/PageSkeleton'
import { countryFlag, countryName } from '@jgb/core/geo-format'
import { getToolDetail } from '@/server/admin.functions'
import type { ToolDetail } from '@/server/admin/data'
import { toolBySlug } from '@/tools'

export const Route = createFileRoute('/admin/tools/$tool/usage')({
  validateSearch: validateRangeSearch,
  loaderDeps: ({ search }) => ({ days: search.days ?? 30 }),
  loader: ({ params, deps }) => getToolDetail({ data: { tool: toolBySlug(params.tool)!.id, days: deps.days } }),
  component: ToolUsage,
  pendingComponent: PageSkeleton,
})

const sumWhere = (rows: ToolDetail['totals'], pred: (r: ToolDetail['totals'][number]) => boolean, key: 'current' | 'previous') =>
  rows.filter(pred).reduce((s, r) => s + r[key], 0)

/** Daily totals for one event, zero-filled, for sparklines. */
function trendOf(d: ToolDetail, event: string) {
  return pivotDays(
    d.daily.filter((r) => r.event === event),
    d.days,
    d.today,
    () => 'n',
    (r) => r.n,
  ).map((c) => c.values.n ?? 0)
}

/** Series values for one dimension, e.g. uses per platform, largest first when rendered. */
type SeriesValue = { key: string; label: string; color: string; value: number }

const sumBy = <S extends { key: string }>(series: readonly S[], d: ToolDetail, events: string[]) =>
  series.map((s) => ({ ...s, value: sumWhere(d.totals, (r) => events.includes(r.event) && r.dimension === s.key, 'current') }))

/** Stat tile naming the most common item ("Top platform: WhatsApp — 63% of uses"). */
function TopTile({ label, items, total, noun }: { label: string; items: SeriesValue[]; total: number; noun: string }) {
  const top = [...items].sort((a, b) => b.value - a.value)[0]
  const has = Boolean(top && top.value > 0)
  return (
    <div className="rounded-2xl border border-white/10 bg-slate-900/80 p-5">
      <div className="flex items-center justify-between text-xs font-semibold uppercase tracking-wider text-slate-300">
        {label} <FaStar className="text-slate-400" aria-hidden="true" />
      </div>
      <div className="mt-2 text-3xl font-bold text-white">{has ? top.label : '—'}</div>
      <div className="mt-1 text-xs text-slate-300">
        {has ? `${fmtPct((top.value / Math.max(1, total)) * 100)} of ${noun}` : `No ${noun} yet`}
      </div>
    </div>
  )
}

/** Ranked bars with each series' color swatch (the same colors as the chart above). */
function SeriesBars({ items, empty }: { items: SeriesValue[]; empty: string }) {
  return (
    <BarList
      color={ACCENT}
      empty={empty}
      items={items
        .filter((i) => i.value > 0)
        .sort((a, b) => b.value - a.value)
        .map((i) => ({
          key: i.key,
          label: (
            <span className="flex items-center gap-2">
              <span className="inline-block h-2.5 w-2.5 rounded-sm" style={{ background: i.color }} aria-hidden="true" />
              {i.label}
            </span>
          ),
          value: i.value,
        }))}
    />
  )
}

function LocationsCard({ detail }: { detail: ToolDetail }) {
  return (
    <Card title="Where it's used" icon={FaGlobeAmericas}>
      <BarList
        color={ACCENT}
        empty="No located uses yet — location is recorded on the live site."
        items={detail.countries.map((c) => ({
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
  )
}

function TextAnyoneUsage({ d }: { d: ToolDetail }) {
  const opens = sumWhere(d.totals, (r) => r.event === 'open_chat', 'current')
  const copies = sumWhere(d.totals, (r) => r.event === 'copy_link', 'current')
  const byPlatform = sumBy(PLATFORM_SERIES, d, ['open_chat', 'copy_link'])
  const chart = pivotDays(
    d.daily.filter((r) => r.event === 'open_chat' || r.event === 'copy_link'),
    d.days,
    d.today,
    (r) => r.dimension,
    (r) => r.n,
  )
  const color = TOOL_COLORS.text

  return (
    <>
      <div className="mb-6 grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatTile
          label="Uses"
          icon={FaBolt}
          color={color}
          value={opens + copies}
          previous={sumWhere(d.totals, () => true, 'previous')}
          trend={trendOf(d, 'open_chat').map((v, i) => v + trendOf(d, 'copy_link')[i])}
        />
        <StatTile
          label="Chats opened"
          icon={FaCommentDots}
          color={color}
          value={opens}
          previous={sumWhere(d.totals, (r) => r.event === 'open_chat', 'previous')}
          trend={trendOf(d, 'open_chat')}
        />
        <StatTile
          label="Links copied"
          icon={FaCopy}
          color={color}
          value={copies}
          previous={sumWhere(d.totals, (r) => r.event === 'copy_link', 'previous')}
          trend={trendOf(d, 'copy_link')}
        />
        <TopTile label="Top platform" items={byPlatform} total={opens + copies} noun="uses" />
      </div>

      <Card title="Uses per day, by platform" className="mb-6">
        <StackedBarChart series={PLATFORM_SERIES} data={chart} emptyText="No chats opened or links copied in this period." />
      </Card>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card title="Platforms">
          <SeriesBars items={byPlatform} empty="No uses yet." />
          {opens + copies > 0 && (
            <p className="mt-4 border-t border-white/5 pt-3 text-xs text-slate-300">
              {fmtPct((opens / (opens + copies)) * 100)} opened the chat directly · {fmtPct((copies / (opens + copies)) * 100)} copied the
              link to share elsewhere
            </p>
          )}
        </Card>
        <LocationsCard detail={d} />
      </div>
    </>
  )
}

function IsItDownUsage({ d, slug }: { d: ToolDetail; slug: string }) {
  const checks = sumWhere(d.totals, (r) => r.event === 'check', 'current')
  const prevChecks = sumWhere(d.totals, (r) => r.event === 'check', 'previous')
  const failing = sumWhere(d.totals, (r) => r.event === 'check' && r.dimension !== 'up', 'current')
  const prevFailing = sumWhere(d.totals, (r) => r.event === 'check' && r.dimension !== 'up', 'previous')
  const chart = pivotDays(
    d.daily.filter((r) => r.event === 'check'),
    d.days,
    d.today,
    (r) => r.dimension,
    (r) => r.n,
  )
  const color = TOOL_COLORS['is-it-down']
  const info = d.checks!

  return (
    <>
      <div className="mb-6 grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatTile
          label="Sites checked"
          icon={FaCheckCircle}
          color={color}
          value={checks}
          previous={prevChecks}
          trend={trendOf(d, 'check')}
        />
        <StatTile
          label="Not up"
          icon={FaExclamationTriangle}
          color="#fab219"
          value={checks ? Math.round((failing / checks) * 100) : 0}
          previous={prevChecks ? Math.round((prevFailing / prevChecks) * 100) : undefined}
          format={(n) => `${n}%`}
          lowerIsBetter
        />
        <StatTile
          label="Avg response"
          icon={FaClock}
          color={ACCENT}
          value={info.avgMs ?? 0}
          format={(n) => (info.avgMs === null ? '—' : fmtMs(n))}
        />
        <StatTile label="Unique domains" icon={FaServer} color={ACCENT} value={info.uniqueDomains} />
      </div>

      <Card title="Checks per day, by result" className="mb-6">
        <StackedBarChart series={STATUS_SERIES} data={chart} unit="checks" emptyText="No checks in this period." />
      </Card>

      <Card title="Average response time" icon={FaClock} className="mb-6">
        <LineChart
          data={info.responseDaily.map((r) => ({ day: r.day, value: r.avgMs }))}
          color={ACCENT}
          format={fmtMs}
          emptyText="No successful responses in this period."
        />
      </Card>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card
          title="Top domains"
          icon={FaServer}
          action={
            <Link to="/admin/tools/$tool/domains" params={{ tool: slug }} className="text-xs font-semibold text-sky-300 hover:underline">
              All domains →
            </Link>
          }
        >
          <BarList
            color={color}
            empty="No checks yet."
            items={info.topDomains.map((t) => ({
              key: t.domain,
              label: t.domain,
              value: t.checks,
              href: (
                <Link
                  to="/admin/tools/$tool/domains/$domain"
                  params={{ tool: slug, domain: t.domain }}
                  className="font-mono hover:underline"
                >
                  {t.domain}
                  {t.down > 0 && <span className="ml-2 text-xs font-sans text-amber-300">▲ {t.down} not up</span>}
                </Link>
              ),
            }))}
          />
        </Card>
        <LocationsCard detail={d} />
      </div>
    </>
  )
}

function QrUsage({ d }: { d: ToolDetail }) {
  const isUse = (r: { event: string }) => r.event === 'download' || r.event === 'copy'
  const downloads = sumWhere(d.totals, (r) => r.event === 'download', 'current')
  const copies = sumWhere(d.totals, (r) => r.event === 'copy', 'current')
  const byType = sumBy(QR_TYPE_SERIES, d, ['download', 'copy'])
  const chart = pivotDays(
    d.daily.filter(isUse),
    d.days,
    d.today,
    (r) => r.dimension,
    (r) => r.n,
  )
  const color = TOOL_COLORS.qr
  const uses = downloads + copies

  return (
    <>
      <div className="mb-6 grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatTile
          label="QR codes made"
          icon={FaBolt}
          color={color}
          value={uses}
          previous={sumWhere(d.totals, isUse, 'previous')}
          trend={trendOf(d, 'download').map((v, i) => v + trendOf(d, 'copy')[i])}
        />
        <StatTile
          label="Downloaded"
          icon={FaDownload}
          color={color}
          value={downloads}
          previous={sumWhere(d.totals, (r) => r.event === 'download', 'previous')}
          trend={trendOf(d, 'download')}
        />
        <StatTile
          label="Copied"
          icon={FaCopy}
          color={color}
          value={copies}
          previous={sumWhere(d.totals, (r) => r.event === 'copy', 'previous')}
          trend={trendOf(d, 'copy')}
        />
        <TopTile label="Most popular" items={byType} total={uses} noun="codes" />
      </div>

      <Card title="QR codes per day, by content type" className="mb-6">
        <StackedBarChart series={QR_TYPE_SERIES} data={chart} unit="codes" emptyText="No QR codes downloaded or copied in this period." />
      </Card>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card title="Content types">
          <SeriesBars items={byType} empty="No codes yet." />
        </Card>
        <LocationsCard detail={d} />
      </div>
    </>
  )
}

function YouTubeUsage({ d }: { d: ToolDetail }) {
  const lookups = sumWhere(d.totals, (r) => r.event === 'lookup', 'current')
  const downloads = sumWhere(d.totals, (r) => r.event === 'download', 'current')
  const bySize = sumBy(YT_SIZE_SERIES, d, ['download'])
  const color = TOOL_COLORS.youtube

  return (
    <>
      <div className="mb-6 grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatTile
          label="Videos looked up"
          icon={FaBolt}
          color={color}
          value={lookups}
          previous={sumWhere(d.totals, (r) => r.event === 'lookup', 'previous')}
          trend={trendOf(d, 'lookup')}
        />
        <StatTile
          label="Downloads"
          icon={FaDownload}
          color={color}
          value={downloads}
          previous={sumWhere(d.totals, (r) => r.event === 'download', 'previous')}
          trend={trendOf(d, 'download')}
        />
        <StatTile
          label="Downloads per lookup"
          icon={FaCopy}
          color={ACCENT}
          value={lookups ? Math.round((downloads / lookups) * 100) : 0}
          format={(n) => (lookups ? `${n}%` : '—')}
        />
        <TopTile label="Favourite size" items={bySize} total={downloads} noun="downloads" />
      </div>

      <Card title="Downloads per day, by size" className="mb-6">
        <StackedBarChart
          series={YT_SIZE_SERIES}
          data={pivotDays(
            d.daily.filter((r) => r.event === 'download'),
            d.days,
            d.today,
            (r) => r.dimension,
            (r) => r.n,
          )}
          unit="downloads"
          emptyText="No thumbnails downloaded in this period."
        />
      </Card>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card title="Sizes downloaded">
          <SeriesBars items={bySize} empty="No downloads yet." />
        </Card>
        <LocationsCard detail={d} />
      </div>
    </>
  )
}

/** Uses of one event, broken down by its dimension: tiles, a stacked daily chart, a ranked list, locations. */
function BreakdownUsage({
  d,
  event,
  series,
  usesLabel,
  noun,
  chartTitle,
  breakdownTitle,
  topLabel,
  extraTiles,
  wide = true,
}: {
  d: ToolDetail
  event: string
  series: readonly { key: string; label: string; color: string }[]
  usesLabel: string
  noun: string
  chartTitle: string
  breakdownTitle: string
  topLabel: string
  extraTiles?: ReactNode
  /** Four tiles per row on desktop (else three). */
  wide?: boolean
}) {
  const uses = sumWhere(d.totals, (r) => r.event === event, 'current')
  const byKey = sumBy(series, d, [event])
  return (
    <>
      <div className={`mb-6 grid grid-cols-2 gap-4 ${wide ? 'lg:grid-cols-4' : 'lg:grid-cols-3'}`}>
        <StatTile
          label={usesLabel}
          icon={FaBolt}
          color={TOOL_COLORS[d.tool]}
          value={uses}
          previous={sumWhere(d.totals, (r) => r.event === event, 'previous')}
          trend={trendOf(d, event)}
        />
        {extraTiles}
        <TopTile label={topLabel} items={byKey} total={uses} noun={noun} />
      </div>

      <Card title={chartTitle} className="mb-6">
        <StackedBarChart
          series={series}
          data={pivotDays(
            d.daily.filter((r) => r.event === event),
            d.days,
            d.today,
            (r) => r.dimension,
            (r) => r.n,
          )}
          unit={noun}
          emptyText={`No ${noun} in this period.`}
        />
      </Card>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card title={breakdownTitle}>
          <SeriesBars items={byKey} empty={`No ${noun} yet.`} />
        </Card>
        <LocationsCard detail={d} />
      </div>
    </>
  )
}

function PasswordUsage({ d }: { d: ToolDetail }) {
  const by = sumBy(PASSWORD_MODE_SERIES, d, ['copy'])
  return (
    <BreakdownUsage
      d={d}
      event="copy"
      series={PASSWORD_MODE_SERIES}
      usesLabel="Copied"
      noun="copies"
      chartTitle="Copied per day, by type"
      breakdownTitle="Passwords vs passphrases"
      topLabel="Most copied"
      extraTiles={by.map((m) => (
        <StatTile key={m.key} label={`${m.label}s`} icon={FaCopy} color={m.color} value={m.value} />
      ))}
    />
  )
}

function ImageUsage({ d }: { d: ToolDetail }) {
  const zips = sumWhere(d.totals, (r) => r.event === 'download_zip', 'current')
  return (
    <BreakdownUsage
      d={d}
      event="compress"
      series={IMAGE_FORMAT_SERIES}
      usesLabel="Batches compressed"
      noun="batches"
      chartTitle="Batches per day, by output format"
      breakdownTitle="Output formats"
      topLabel="Favourite format"
      wide={false}
      extraTiles={
        <StatTile
          label="ZIP downloads"
          icon={FaDownload}
          color={TOOL_COLORS.image}
          value={zips}
          previous={sumWhere(d.totals, (r) => r.event === 'download_zip', 'previous')}
          trend={trendOf(d, 'download_zip')}
        />
      }
    />
  )
}

function LinkPreviewUsage({ d }: { d: ToolDetail }) {
  const checks = sumWhere(d.totals, (r) => r.event === 'check', 'current')
  const ok = sumWhere(d.totals, (r) => r.event === 'check' && r.dimension === 'ok', 'current')
  const errors = sumWhere(d.totals, (r) => r.event === 'check' && r.dimension === 'error', 'current')
  return (
    <BreakdownUsage
      d={d}
      event="check"
      series={PREVIEW_VERDICT_SERIES}
      usesLabel="Links checked"
      noun="checks"
      chartTitle="Checks per day, by result"
      breakdownTitle="Results"
      topLabel="Most common result"
      extraTiles={
        <>
          <StatTile
            label="Looked great"
            icon={FaCheckCircle}
            color="#0ca30c"
            value={checks ? Math.round((ok / checks) * 100) : 0}
            format={(n) => (checks ? `${n}%` : '—')}
          />
          <StatTile
            label="Needed fixing"
            icon={FaExclamationTriangle}
            color="#d03b3b"
            value={checks ? Math.round((errors / checks) * 100) : 0}
            format={(n) => (checks ? `${n}%` : '—')}
            lowerIsBetter
          />
        </>
      }
    />
  )
}

function IpUsage({ d }: { d: ToolDetail }) {
  const lookups = sumWhere(d.totals, (r) => r.event === 'lookup', 'current')
  const copies = sumWhere(d.totals, (r) => r.event === 'copy', 'current')
  const color = TOOL_COLORS.ip
  return (
    <>
      <div className="mb-6 grid grid-cols-2 gap-4 lg:grid-cols-3">
        <StatTile
          label="Lookups"
          icon={FaBolt}
          color={color}
          value={lookups}
          previous={sumWhere(d.totals, (r) => r.event === 'lookup', 'previous')}
          trend={trendOf(d, 'lookup')}
        />
        <StatTile
          label="IP copied"
          icon={FaCopy}
          color={color}
          value={copies}
          previous={sumWhere(d.totals, (r) => r.event === 'copy', 'previous')}
          trend={trendOf(d, 'copy')}
        />
        <StatTile
          label="Copied per lookup"
          icon={FaCopy}
          color={ACCENT}
          value={lookups ? Math.round((copies / lookups) * 100) : 0}
          format={(n) => (lookups ? `${n}%` : '—')}
        />
      </div>
      <Card title="Lookups per day" className="mb-6">
        <StackedBarChart
          series={LOOKUP_SERIES}
          data={pivotDays(
            d.daily.filter((r) => r.event === 'lookup'),
            d.days,
            d.today,
            () => 'lookup',
            (r) => r.n,
          )}
          unit="lookups"
          emptyText="No lookups in this period."
        />
      </Card>
      <LocationsCard detail={d} />
    </>
  )
}

function WordCounterUsage({ d }: { d: ToolDetail }) {
  const copies = sumWhere(d.totals, (r) => r.event === 'copy', 'current')
  const clears = sumWhere(d.totals, (r) => r.event === 'clear', 'current')
  const color = TOOL_COLORS['word-counter']
  return (
    <>
      <div className="mb-6 grid grid-cols-2 gap-4 lg:grid-cols-3">
        <StatTile
          label="Texts copied"
          icon={FaBolt}
          color={color}
          value={copies}
          previous={sumWhere(d.totals, (r) => r.event === 'copy', 'previous')}
          trend={trendOf(d, 'copy')}
        />
        <StatTile
          label="Cleared"
          icon={FaCopy}
          color={ACCENT}
          value={clears}
          previous={sumWhere(d.totals, (r) => r.event === 'clear', 'previous')}
          trend={trendOf(d, 'clear')}
        />
      </div>
      <Card title="Texts copied per day" className="mb-6">
        <StackedBarChart
          series={WORD_COPY_SERIES}
          data={pivotDays(
            d.daily.filter((r) => r.event === 'copy'),
            d.days,
            d.today,
            () => 'copy',
            (r) => r.n,
          )}
          unit="copies"
          emptyText="No texts copied in this period."
        />
      </Card>
      <LocationsCard detail={d} />
    </>
  )
}

function ProofreaderUsage({ d }: { d: ToolDetail }) {
  const checks = sumWhere(d.totals, (r) => r.event === 'check', 'current')
  const fixes = sumWhere(d.totals, (r) => r.event === 'fix', 'current')
  const fixAlls = sumWhere(d.totals, (r) => r.event === 'fix_all', 'current')
  const copies = sumWhere(d.totals, (r) => r.event === 'copy', 'current')
  const byGroup = sumBy(PROOF_GROUP_SERIES, d, ['fix'])
  const color = TOOL_COLORS.proofreader
  return (
    <>
      <div className="mb-6 grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatTile
          label="Texts checked"
          icon={FaCheckCircle}
          color={color}
          value={checks}
          previous={sumWhere(d.totals, (r) => r.event === 'check', 'previous')}
          trend={trendOf(d, 'check')}
        />
        <StatTile
          label="Fixes applied"
          icon={FaBolt}
          color={color}
          value={fixes}
          previous={sumWhere(d.totals, (r) => r.event === 'fix', 'previous')}
          trend={trendOf(d, 'fix')}
        />
        <StatTile
          label="Fix all"
          icon={FaStar}
          color={ACCENT}
          value={fixAlls}
          previous={sumWhere(d.totals, (r) => r.event === 'fix_all', 'previous')}
          trend={trendOf(d, 'fix_all')}
        />
        <StatTile
          label="Texts copied"
          icon={FaCopy}
          color={ACCENT}
          value={copies}
          previous={sumWhere(d.totals, (r) => r.event === 'copy', 'previous')}
          trend={trendOf(d, 'copy')}
        />
      </div>
      <Card title="Fixes per day, by kind of mistake" className="mb-6">
        <StackedBarChart
          series={PROOF_GROUP_SERIES}
          data={pivotDays(
            d.daily.filter((r) => r.event === 'fix'),
            d.days,
            d.today,
            (r) => r.dimension,
            (r) => r.n,
          )}
          unit="fixes"
          emptyText="No fixes applied in this period."
        />
      </Card>
      <div className="grid gap-4 lg:grid-cols-2">
        <Card title="Kinds of mistake fixed">
          <SeriesBars items={byGroup} empty="No fixes yet." />
        </Card>
        <LocationsCard detail={d} />
      </div>
    </>
  )
}

function ToolUsage() {
  const d = Route.useLoaderData()
  const { tool: slug } = Route.useParams()
  return (
    <>
      <div className="mb-4 flex items-center justify-between gap-4">
        <p className="text-sm text-slate-300">
          Last {d.days} days, compared with the {d.days} days before.
        </p>
        <RangePicker days={d.days} />
      </div>
      {d.tool === 'text' && <TextAnyoneUsage d={d} />}
      {d.tool === 'is-it-down' && <IsItDownUsage d={d} slug={slug} />}
      {d.tool === 'qr' && <QrUsage d={d} />}
      {d.tool === 'youtube' && <YouTubeUsage d={d} />}
      {d.tool === 'password' && <PasswordUsage d={d} />}
      {d.tool === 'ip' && <IpUsage d={d} />}
      {d.tool === 'image' && <ImageUsage d={d} />}
      {d.tool === 'link-preview' && <LinkPreviewUsage d={d} />}
      {d.tool === 'word-counter' && <WordCounterUsage d={d} />}
      {d.tool === 'proofreader' && <ProofreaderUsage d={d} />}
    </>
  )
}
