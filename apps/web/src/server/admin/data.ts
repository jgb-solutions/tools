import { and, count, countDistinct, desc, eq, gte, inArray, isNotNull, isNull, lt, min, or, sql, type SQL } from 'drizzle-orm'
import { getDb, schema } from '@/db'
import { version } from '../../../package.json'
import { isToolUse, TOOL_USE_EVENTS } from '@jgb/core/usage-events'
import type { LookupFilters, RangeDays } from '@/lib/admin-filters'

/*
 * Admin dashboard reads. Deliberately NOT prepared statements (src/db/prepared.ts): they run only
 * when the admin opens an admin page, a few times a day, so building them per call costs nothing
 * that matters (decided 2026-12-03). If one of these queries ever moves onto a public request path,
 * prepare it there.
 */

/** ISO date (YYYY-MM-DD) `n` days before today, UTC. */
const daysAgo = (n: number) => new Date(Date.now() - n * 86400_000).toISOString().slice(0, 10)

const toIso = (d: Date | number | string | null) => (d === null || d === '' ? null : new Date(d).toISOString())

/** The moment `n` days ago. */
const since = (n: number) => new Date(Date.now() - n * 86400_000)

/** SUM of an integer column, as a number (0 when there are no rows). */
const total = (col: SQL | SQL.Aliased | { getSQL(): SQL }) => sql<number>`coalesce(sum(${col}), 0)`.mapWith(Number)
/** SUM of an integer column over the rows matching `cond` only. */
const totalWhere = (col: { getSQL(): SQL }, cond: SQL) =>
  sql<number>`coalesce(sum(case when ${cond} then ${col} else 0 end), 0)`.mapWith(Number)
/** Rounded average of an integer column (null when there are no rows). */
const average = (expr: SQL | { getSQL(): SQL }) => sql<number | null>`cast(round(avg(${expr})) as integer)`.mapWith(Number)
/** A timestamp column's UTC day, YYYY-MM-DD. */
const utcDay = (col: { getSQL(): SQL }) => sql<string>`strftime('%Y-%m-%d', ${col} / 1000, 'unixepoch')`

// ---------------------------------------------------------------------------------------------
// Overview
// ---------------------------------------------------------------------------------------------

export type OverviewData = {
  days: RangeDays
  /** Last day of the range (UTC, YYYY-MM-DD) — charts count back from it. */
  today: string
  kpis: { key: string; label: string; value: number; previous: number; trend: number[] }[]
  daily: { day: string; tool: string; uses: number }[]
  devices: { total: number; active: number }
  topCountries: { country: string | null; uses: number }[]
  topDomains: { domain: string; checks: number }[]
  recentLookups: { id: number; domain: string; status: string; country: string | null; region: string | null; checkedAt: string }[]
}

/** SQL filter matching only "tool use" events (see TOOL_USE_EVENTS). */
const toolUseFilter = () =>
  or(
    ...Object.entries(TOOL_USE_EVENTS).map(([tool, events]) =>
      and(eq(schema.usageDaily.tool, tool), inArray(schema.usageDaily.event, [...events])),
    ),
  )

const KPI_DEFS = [
  { key: 'uses', label: 'Tool uses', tool: null, event: null },
  { key: 'checks', label: 'Sites checked', tool: 'is-it-down', event: 'check' },
  { key: 'chats', label: 'Chats opened', tool: 'text', event: 'open_chat' },
  { key: 'copies', label: 'Links copied', tool: 'text', event: 'copy_link' },
] as const

/** The `days` ISO dates ending today (UTC), oldest first. */
const dayList = (days: number) => Array.from({ length: days }, (_, i) => daysAgo(days - 1 - i))

export async function getOverview({ days }: { days: RangeDays }): Promise<OverviewData> {
  const db = await getDb()
  const u = schema.usageDaily
  const g = schema.usageGeoDaily
  const c = schema.siteChecks
  const start = daysAgo(days - 1)
  const prevStart = daysAgo(days * 2 - 1)

  const [totals, dailyEvents, [devTotal], [devActive], countries, domains, recent] = await Promise.all([
    db
      .select({
        tool: u.tool,
        event: u.event,
        current: totalWhere(u.count, gte(u.day, start)!),
        previous: totalWhere(u.count, lt(u.day, start)!),
      })
      .from(u)
      .where(gte(u.day, prevStart))
      .groupBy(u.tool, u.event),
    db
      .select({ day: u.day, tool: u.tool, event: u.event, n: total(u.count) })
      .from(u)
      .where(and(gte(u.day, start), toolUseFilter()))
      .groupBy(u.day, u.tool, u.event),
    db.select({ n: count() }).from(schema.devices),
    db
      .select({ n: count() })
      .from(schema.devices)
      .where(gte(schema.devices.lastSeenAt, since(days))),
    db
      .select({ country: g.country, uses: total(g.count) })
      .from(g)
      .where(gte(g.day, start))
      .groupBy(g.country)
      .orderBy(desc(sql`2`))
      .limit(6),
    db
      .select({ domain: c.domain, checks: count() })
      .from(c)
      .where(gte(c.checkedAt, since(days)))
      .groupBy(c.domain)
      .orderBy(desc(count()))
      .limit(6),
    db
      .select({ id: c.id, domain: c.domain, status: c.status, country: c.country, region: c.region, checkedAt: c.checkedAt })
      .from(c)
      .orderBy(desc(c.checkedAt))
      .limit(8),
  ])

  const dayKeys = dayList(days)
  const trendFor = (match: (tool: string, event: string) => boolean) => {
    const byDay = new Map<string, number>()
    for (const r of dailyEvents) if (match(r.tool, r.event)) byDay.set(String(r.day), (byDay.get(String(r.day)) ?? 0) + r.n)
    return dayKeys.map((d) => byDay.get(d) ?? 0)
  }

  const kpis = KPI_DEFS.map((def) => {
    const match = (tool: string, event: string) => (def.event === null ? isToolUse(tool, event) : event === def.event && tool === def.tool)
    const rows = totals.filter((t) => match(t.tool, t.event))
    return {
      key: def.key,
      label: def.label,
      value: rows.reduce((s, r) => s + r.current, 0),
      previous: rows.reduce((s, r) => s + r.previous, 0),
      trend: trendFor(match),
    }
  })

  const dailyByTool = new Map<string, number>()
  for (const r of dailyEvents) {
    const k = `${String(r.day)}|${r.tool}`
    dailyByTool.set(k, (dailyByTool.get(k) ?? 0) + r.n)
  }

  return {
    days,
    today: daysAgo(0),
    kpis,
    daily: [...dailyByTool].map(([k, uses]) => {
      const [day, tool] = k.split('|')
      return { day, tool, uses }
    }),
    devices: { total: devTotal.n, active: devActive.n },
    topCountries: countries.map((x) => ({ country: x.country || null, uses: x.uses })),
    topDomains: domains,
    recentLookups: recent.map((r) => ({ ...r, checkedAt: toIso(r.checkedAt)! })),
  }
}

// ---------------------------------------------------------------------------------------------
// Is It Down
// ---------------------------------------------------------------------------------------------

export type DomainRow = {
  domain: string
  checks: number
  upPercent: number
  lastStatus: string
  lastHttpStatus: number | null
  lastResponseMs: number | null
  lastCheckedAt: string
  lastDownAt: string | null
}
export type RecentCheckRow = {
  id: number
  domain: string
  status: string
  httpStatus: number | null
  responseMs: number
  checkedAt: string
  country: string | null
  region: string | null
}

export async function getIsItDownData() {
  const db = await getDb()
  const d = schema.domainStats
  const c = schema.siteChecks
  const mapDomain = (r: typeof d.$inferSelect): DomainRow => ({
    domain: r.domain,
    checks: r.checks,
    upPercent: r.checks ? Math.round((r.upCount / r.checks) * 100) : 0,
    lastStatus: r.lastStatus,
    lastHttpStatus: r.lastHttpStatus,
    lastResponseMs: r.lastResponseMs,
    lastCheckedAt: toIso(r.lastCheckedAt)!,
    lastDownAt: toIso(r.lastDownAt),
  })

  const [top, down, recent, [checks24h]] = await Promise.all([
    db.select().from(d).orderBy(desc(d.checks)).limit(25),
    db.select().from(d).where(isNotNull(d.lastDownAt)).orderBy(desc(d.lastDownAt)).limit(10),
    // Deliberately no device id or full URL: domain, outcome and approximate location only.
    db
      .select({
        id: c.id,
        domain: c.domain,
        status: c.status,
        httpStatus: c.httpStatus,
        responseMs: c.responseMs,
        checkedAt: c.checkedAt,
        country: c.country,
        region: c.region,
      })
      .from(c)
      .orderBy(desc(c.checkedAt))
      .limit(30),
    db
      .select({ n: count() })
      .from(c)
      .where(gte(c.checkedAt, since(1))),
  ])

  return {
    topDomains: top.map(mapDomain),
    recentlyDown: down.map(mapDomain),
    recentChecks: recent.map((r): RecentCheckRow => ({ ...r, checkedAt: toIso(r.checkedAt)! })),
    checks24h: checks24h.n,
  }
}

export async function resetDomainStats({ domain }: { domain: string }): Promise<void> {
  const db = await getDb()
  await db.delete(schema.domainStats).where(eq(schema.domainStats.domain, domain))
}

// ---------------------------------------------------------------------------------------------
// System & maintenance
// ---------------------------------------------------------------------------------------------

export type SystemInfo = {
  version: string
  runtime: string
  database: { ok: boolean; latencyMs: number | null; error?: string }
  tables: { name: string; rows: number }[]
  oldestCheck: string | null
  oldestUsageDay: string | null
}

export async function getSystemInfo(): Promise<SystemInfo> {
  const runtime = 'Cloudflare Workers'
  const base = { version, runtime, tables: [], oldestCheck: null, oldestUsageDay: null }

  try {
    const db = await getDb()
    const t0 = performance.now()
    await db.run(sql`select 1`)
    const latencyMs = Math.round(performance.now() - t0)

    const tables = [
      ['devices', schema.devices],
      ['site_checks', schema.siteChecks],
      ['domain_stats', schema.domainStats],
      ['usage_daily', schema.usageDaily],
      ['usage_geo_daily', schema.usageGeoDaily],
      ['tool_state', schema.toolState],
    ] as const
    // Exact counts scan each table. Fine while they're small (2026-12-03: 35 site checks, 83 usage
    // rows); past ~100k site_checks rows, switch to counters or a cached summary.
    const counts = await Promise.all(tables.map(([, t]) => db.select({ n: count() }).from(t)))
    const [[oldestCheck], [oldestUsage]] = await Promise.all([
      db.select({ at: min(schema.siteChecks.checkedAt) }).from(schema.siteChecks),
      db.select({ day: min(schema.usageDaily.day) }).from(schema.usageDaily),
    ])

    return {
      ...base,
      database: { ok: true, latencyMs },
      tables: tables.map(([name], i) => ({ name, rows: counts[i][0].n })),
      oldestCheck: toIso(oldestCheck.at),
      oldestUsageDay: oldestUsage.day ? String(oldestUsage.day) : null,
    }
  } catch (e) {
    return { ...base, database: { ok: false, latencyMs: null, error: (e as Error).message } }
  }
}

/** Delete check history or usage rows older than N days (minimum 7). Returns rows deleted. */
export async function purgeOldData(data: { target: 'checks' | 'usage'; olderThanDays: number }): Promise<{ deleted: number }> {
  const db = await getDb()
  if (data.target === 'checks') {
    const rows = await db
      .delete(schema.siteChecks)
      .where(lt(schema.siteChecks.checkedAt, since(data.olderThanDays)))
      .returning({ id: schema.siteChecks.id })
    return { deleted: rows.length }
  }
  const rows = await db
    .delete(schema.usageDaily)
    .where(lt(schema.usageDaily.day, daysAgo(data.olderThanDays)))
    .returning({ day: schema.usageDaily.day })
  const geoRows = await db
    .delete(schema.usageGeoDaily)
    .where(lt(schema.usageGeoDaily.day, daysAgo(data.olderThanDays)))
    .returning({ day: schema.usageGeoDaily.day })
  return { deleted: rows.length + geoRows.length }
}

// ---------------------------------------------------------------------------------------------
// Lookup log (Is It Down) — who looked up what, from roughly where
// ---------------------------------------------------------------------------------------------

const LOOKUPS_PAGE_SIZE = 50

export type LookupRow = {
  id: number
  checkedAt: string
  domain: string
  status: string
  httpStatus: number | null
  responseMs: number
  error: string | null
  country: string | null
  region: string | null
}

/** WHERE clause for the lookup filters (everything except page). */
function lookupWhere(f: LookupFilters): SQL | undefined {
  const c = schema.siteChecks
  const where: SQL[] = []
  // SQLite's LIKE ignores ASCII case, like Postgres' ILIKE did.
  if (f.q) where.push(sql`${c.domain} like ${`%${likeEscape(f.q)}%`} escape '\\'`)
  if (f.country === '??') where.push(isNull(c.country))
  else if (f.country) where.push(eq(c.country, f.country))
  if (f.status) where.push(eq(c.status, f.status))
  if (f.days) where.push(gte(c.checkedAt, since(f.days)))
  return where.length ? and(...where) : undefined
}

/** Escape LIKE wildcards so user input is matched literally. */
const likeEscape = (s: string) => s.replace(/[\\%_]/g, (m) => `\\${m}`)

export async function getLookups(data: LookupFilters) {
  const db = await getDb()
  const c = schema.siteChecks
  const filter = lookupWhere(data)

  const [rows, [{ n }], countries] = await Promise.all([
    db
      .select({
        id: c.id,
        checkedAt: c.checkedAt,
        domain: c.domain,
        status: c.status,
        httpStatus: c.httpStatus,
        responseMs: c.responseMs,
        error: c.error,
        country: c.country,
        region: c.region,
      })
      .from(c)
      .where(filter)
      .orderBy(desc(c.checkedAt))
      .limit(LOOKUPS_PAGE_SIZE)
      .offset((data.page - 1) * LOOKUPS_PAGE_SIZE),
    db.select({ n: count() }).from(c).where(filter),
    // Options for the country filter: every country that has lookups, busiest first. It reads every
    // site check (from the country index); past ~100k site_checks rows, keep a small list instead.
    db.select({ country: c.country, lookups: count() }).from(c).groupBy(c.country).orderBy(desc(count())),
  ])

  return {
    filters: data,
    total: n,
    pageSize: LOOKUPS_PAGE_SIZE,
    rows: rows.map((r): LookupRow => ({ ...r, checkedAt: toIso(r.checkedAt)! })),
    countries: countries.map((x) => ({ country: x.country, lookups: x.lookups })),
  }
}

// ---------------------------------------------------------------------------------------------
// Visitor locations (tool uses by country / region)
// ---------------------------------------------------------------------------------------------

export type LocationRow = {
  country: string | null
  total: number
  byTool: Record<string, number>
  regions: { region: string; uses: number }[]
}

export async function getVisitorLocations({
  days,
}: {
  days: RangeDays
}): Promise<{ days: RangeDays; rows: LocationRow[]; lookupCountries: { country: string | null; lookups: number }[] }> {
  const db = await getDb()
  const g = schema.usageGeoDaily
  const c = schema.siteChecks
  const [uses, lookups] = await Promise.all([
    db
      .select({ country: g.country, region: g.region, tool: g.tool, uses: total(g.count) })
      .from(g)
      .where(gte(g.day, daysAgo(days - 1)))
      .groupBy(g.country, g.region, g.tool),
    db
      .select({ country: c.country, lookups: count() })
      .from(c)
      .where(gte(c.checkedAt, since(days)))
      .groupBy(c.country)
      .orderBy(desc(count())),
  ])

  const byCountry = new Map<string, LocationRow>()
  for (const v of uses) {
    const row = byCountry.get(v.country) ?? { country: v.country || null, total: 0, byTool: {}, regions: [] }
    row.total += v.uses
    row.byTool[v.tool] = (row.byTool[v.tool] ?? 0) + v.uses
    if (v.region) {
      const r = row.regions.find((x) => x.region === v.region)
      if (r) r.uses += v.uses
      else row.regions.push({ region: v.region, uses: v.uses })
    }
    byCountry.set(v.country, row)
  }
  const rows = [...byCountry.values()].sort((a, b) => b.total - a.total)
  rows.forEach((r) => r.regions.sort((a, b) => b.uses - a.uses))
  return { days, rows, lookupCountries: lookups }
}

const CSV_LIMIT = 10_000
const csvCell = (v: unknown) => {
  const str = v === null || v === undefined ? '' : String(v)
  // Quote when needed; neutralise spreadsheet formulas (=, +, -, @) in user-supplied text.
  const safe = /^[=+\-@]/.test(str) ? `'${str}` : str
  return /[",\n]/.test(safe) ? `"${safe.replace(/"/g, '""')}"` : safe
}

/** Lookups matching the filters as CSV (newest first, up to 10,000 rows). */
export async function exportLookupsCsv(data: LookupFilters): Promise<{ csv: string; rows: number; truncated: boolean }> {
  const db = await getDb()
  const c = schema.siteChecks
  const rows = await db
    .select({
      checkedAt: c.checkedAt,
      domain: c.domain,
      status: c.status,
      httpStatus: c.httpStatus,
      responseMs: c.responseMs,
      error: c.error,
      country: c.country,
      region: c.region,
    })
    .from(c)
    .where(lookupWhere(data))
    .orderBy(desc(c.checkedAt))
    .limit(CSV_LIMIT + 1)
  const truncated = rows.length > CSV_LIMIT
  const header = ['checked_at', 'domain', 'status', 'http_status', 'response_ms', 'error', 'country', 'region']
  const lines = rows
    .slice(0, CSV_LIMIT)
    .map((r) => [toIso(r.checkedAt), r.domain, r.status, r.httpStatus, r.responseMs, r.error, r.country, r.region].map(csvCell).join(','))
  return { csv: [header.join(','), ...lines].join('\n') + '\n', rows: lines.length, truncated }
}

// ---------------------------------------------------------------------------------------------
// Tool detail
// ---------------------------------------------------------------------------------------------

export type ToolDetail = {
  tool: string
  days: RangeDays
  today: string
  /** Daily counts per event + dimension (dimension '' when none). */
  daily: { day: string; event: string; dimension: string; n: number }[]
  totals: { event: string; dimension: string; current: number; previous: number }[]
  countries: { country: string | null; uses: number }[]
  /** Is It Down only. */
  checks?: {
    responseDaily: { day: string; avgMs: number | null }[]
    avgMs: number | null
    uniqueDomains: number
    topDomains: { domain: string; checks: number; down: number }[]
  }
}

export async function getToolDetail({ tool, days }: { tool: string; days: RangeDays }): Promise<ToolDetail> {
  const db = await getDb()
  const u = schema.usageDaily
  const g = schema.usageGeoDaily
  const start = daysAgo(days - 1)

  const [daily, totals, countries] = await Promise.all([
    db
      .select({ day: u.day, event: u.event, dimension: u.dimension, n: total(u.count) })
      .from(u)
      .where(and(eq(u.tool, tool), gte(u.day, start)))
      .groupBy(u.day, u.event, u.dimension),
    db
      .select({
        event: u.event,
        dimension: u.dimension,
        current: totalWhere(u.count, gte(u.day, start)!),
        previous: totalWhere(u.count, lt(u.day, start)!),
      })
      .from(u)
      .where(and(eq(u.tool, tool), gte(u.day, daysAgo(days * 2 - 1))))
      .groupBy(u.event, u.dimension),
    db
      .select({ country: g.country, uses: total(g.count) })
      .from(g)
      .where(and(eq(g.tool, tool), gte(g.day, start)))
      .groupBy(g.country)
      .orderBy(desc(sql`2`))
      .limit(10),
  ])

  const result: ToolDetail = {
    tool,
    days,
    today: daysAgo(0),
    daily: daily.map((d) => ({ ...d, day: String(d.day) })),
    totals,
    countries: countries.map((x) => ({ country: x.country || null, uses: x.uses })),
  }

  if (tool === 'is-it-down') {
    const c = schema.siteChecks
    const from = since(days)
    const [resp, [agg], top] = await Promise.all([
      db
        .select({
          day: utcDay(c.checkedAt),
          avgMs: average(c.responseMs),
        })
        .from(c)
        .where(and(gte(c.checkedAt, from), inArray(c.status, ['up', 'down'])))
        .groupBy(sql`1`),
      db
        .select({
          avgMs: average(sql`case when ${c.status} in ('up', 'down') then ${c.responseMs} end`),
          uniqueDomains: countDistinct(c.domain),
        })
        .from(c)
        .where(gte(c.checkedAt, from)),
      db
        .select({ domain: c.domain, checks: count(), down: totalWhere(sql`1`, sql`${c.status} <> 'up'`) })
        .from(c)
        .where(gte(c.checkedAt, from))
        .groupBy(c.domain)
        .orderBy(desc(count()))
        .limit(10),
    ])
    const byDay = new Map(resp.map((r) => [r.day, r.avgMs]))
    result.checks = {
      responseDaily: dayList(days).map((day) => ({ day, avgMs: byDay.get(day) ?? null })),
      avgMs: agg?.avgMs ?? null,
      uniqueDomains: agg?.uniqueDomains ?? 0,
      topDomains: top,
    }
  }
  return result
}

// ---------------------------------------------------------------------------------------------
// Domain detail
// ---------------------------------------------------------------------------------------------

export type DomainDetail = {
  domain: string
  today: string
  stats: DomainRow | null
  daily: { day: string; status: string; n: number }[]
  responseDaily: { day: string; avgMs: number | null }[]
  countries: { country: string | null; lookups: number }[]
  recent: LookupRow[]
  firstSeen: string | null
}

const DOMAIN_DAYS = 90

export async function getDomainDetail({ domain }: { domain: string }): Promise<DomainDetail> {
  const db = await getDb()
  const c = schema.siteChecks
  const d = schema.domainStats
  const from = since(DOMAIN_DAYS)
  const dayExpr = utcDay(c.checkedAt)

  const [[stats], daily, resp, countries, recent, [first]] = await Promise.all([
    db.select().from(d).where(eq(d.domain, domain)),
    db
      .select({ day: dayExpr, status: c.status, n: count() })
      .from(c)
      .where(and(eq(c.domain, domain), gte(c.checkedAt, from)))
      .groupBy(sql`1`, c.status),
    db
      .select({ day: dayExpr, avgMs: average(c.responseMs) })
      .from(c)
      .where(and(eq(c.domain, domain), gte(c.checkedAt, from), inArray(c.status, ['up', 'down'])))
      .groupBy(sql`1`),
    db
      .select({ country: c.country, lookups: count() })
      .from(c)
      .where(eq(c.domain, domain))
      .groupBy(c.country)
      .orderBy(desc(count()))
      .limit(10),
    db
      .select({
        id: c.id,
        checkedAt: c.checkedAt,
        domain: c.domain,
        status: c.status,
        httpStatus: c.httpStatus,
        responseMs: c.responseMs,
        error: c.error,
        country: c.country,
        region: c.region,
      })
      .from(c)
      .where(eq(c.domain, domain))
      .orderBy(desc(c.checkedAt))
      .limit(25),
    db
      .select({ at: min(c.checkedAt) })
      .from(c)
      .where(eq(c.domain, domain)),
  ])

  const byDay = new Map(resp.map((r) => [r.day, r.avgMs]))
  return {
    domain,
    today: daysAgo(0),
    stats: stats
      ? {
          domain: stats.domain,
          checks: stats.checks,
          upPercent: stats.checks ? Math.round((stats.upCount / stats.checks) * 100) : 0,
          lastStatus: stats.lastStatus,
          lastHttpStatus: stats.lastHttpStatus,
          lastResponseMs: stats.lastResponseMs,
          lastCheckedAt: toIso(stats.lastCheckedAt)!,
          lastDownAt: toIso(stats.lastDownAt),
        }
      : null,
    daily: daily.map((r) => ({ day: r.day, status: r.status, n: r.n })),
    responseDaily: dayList(DOMAIN_DAYS).map((day) => ({ day, avgMs: byDay.get(day) ?? null })),
    countries,
    recent: recent.map((r) => ({ ...r, checkedAt: toIso(r.checkedAt)! })),
    firstSeen: toIso(first?.at ?? null),
  }
}
