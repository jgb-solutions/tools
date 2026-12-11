import type { CheckResult, DomainSummary, HistoryEntry } from '@jgb/core/api'
import { and, desc, eq, max, notInArray, sql } from 'drizzle-orm'
import { getDb, schema, type Db } from '@/db'
import { excluded, preparedFor } from '@/db/prepared'
import { ensureDeviceId, readDeviceId } from './device'
import { getRequestGeo } from './geo'
import { recordUsage } from './record-usage'
import type { RequestScope } from './request'
import { probeSite, type SiteProbe } from '@jgb/core/outbound/is-it-down'
import { ownSiteFetcher } from './own-site-fetch'

// Server-only: Is It Down's check, storage, stats and per-browser history. Called by the RPC router
// (src/server/rpc/router.ts), which also applies the rate limit.

const HISTORY_KEEP = 50
const HISTORY_SHOW = 8

const s = schema.domainStats
const c = schema.siteChecks
const ph = sql.placeholder

// Built once per database (src/db/prepared.ts). Times are passed in (defaults would be frozen);
// `downAt` is raw SQL, so it's in milliseconds, or null when the site is up.
const foldIntoStats = preparedFor((db: Db) =>
  db
    .insert(s)
    .values({
      domain: ph('domain'),
      checks: 1,
      upCount: ph('up'),
      downCount: ph('down'),
      lastStatus: ph('status'),
      lastHttpStatus: ph('httpStatus'),
      lastResponseMs: ph('responseMs'),
      lastCheckedAt: ph('now'),
      lastDownAt: sql`${ph('downAt')}`,
    })
    .onConflictDoUpdate({
      target: s.domain,
      set: {
        checks: sql`${s.checks} + 1`,
        upCount: sql`${s.upCount} + ${excluded(s.upCount)}`,
        downCount: sql`${s.downCount} + ${excluded(s.downCount)}`,
        lastStatus: excluded(s.lastStatus),
        lastHttpStatus: excluded(s.lastHttpStatus),
        lastResponseMs: excluded(s.lastResponseMs),
        lastCheckedAt: excluded(s.lastCheckedAt),
        // A check that's up keeps the last time the site was down.
        lastDownAt: sql`coalesce(${excluded(s.lastDownAt)}, ${s.lastDownAt})`,
      },
    })
    .returning({ checks: s.checks, upCount: s.upCount, lastDownAt: s.lastDownAt })
    .prepare(),
)
const insertCheck = preparedFor((db: Db) =>
  db
    .insert(c)
    .values({
      deviceId: ph('deviceId'),
      url: ph('url'),
      domain: ph('domain'),
      status: ph('status'),
      httpStatus: ph('httpStatus'),
      responseMs: ph('responseMs'),
      finalUrl: ph('finalUrl'),
      error: ph('error'),
      country: ph('country'),
      region: ph('region'),
      checkedAt: ph('now'),
    })
    .prepare(),
)
// Keep only the most recent checks per device.
const pruneHistory = preparedFor((db: Db) => {
  const keep = db
    .select({ id: c.id })
    .from(c)
    .where(eq(c.deviceId, ph('deviceId')))
    .orderBy(desc(c.checkedAt))
    .limit(HISTORY_KEEP)
  return db
    .delete(c)
    .where(and(eq(c.deviceId, ph('deviceId')), notInArray(c.id, keep)))
    .prepare()
})
// One row per URL, its latest check (SQLite returns the other columns from the max() row).
const latestChecked = max(c.checkedAt)
const recentChecks = preparedFor((db: Db) =>
  db
    .select({ url: c.url, status: c.status, checkedAt: latestChecked })
    .from(c)
    .where(eq(c.deviceId, ph('deviceId')))
    .groupBy(c.url)
    .orderBy(desc(latestChecked))
    .limit(HISTORY_SHOW)
    .prepare(),
)
const clearChecks = preparedFor((db: Db) =>
  db
    .delete(c)
    .where(eq(c.deviceId, ph('deviceId')))
    .prepare(),
)

/** Hostname used to group stats: lowercase, without a leading "www.". */
const statsDomain = (url: URL) => url.hostname.toLowerCase().replace(/^www\./, '')

/**
 * Fold the check into the domain's global stats and, when `history` is on, save it to this
 * browser's "Recent checks" list.
 */
async function persist(req: RequestScope, { result, valid, reached }: SiteProbe, history: boolean): Promise<DomainSummary | undefined> {
  if (!valid) return undefined
  const db = await getDb()
  const domain = statsDomain(new URL(result.url))
  const isUp = result.status === 'up'

  // The history writes depend on each other (device, then check, then prune) but not on the stats,
  // so both go to D1 together: the visitor waits for the longer chain, not the sum.
  const saving = history ? saveToHistory(req, result, domain) : Promise.resolve()
  if (!reached) {
    await saving
    return undefined
  }

  const now = new Date()
  const stats = foldIntoStats(db).get({
    domain,
    up: isUp ? 1 : 0,
    down: isUp ? 0 : 1,
    status: result.status,
    httpStatus: 'httpStatus' in result ? result.httpStatus : null,
    responseMs: result.responseMs,
    now,
    downAt: isUp ? null : now.getTime(),
  })
  const [row] = await Promise.all([stats, saving])
  if (!row) throw new Error('domain stats upsert returned no row')

  return {
    checks: row.checks,
    upPercent: Math.round((row.upCount / row.checks) * 100),
    lastDownAt: row.lastDownAt ? new Date(row.lastDownAt).toISOString() : null,
  }
}

/** Save one check to this browser's history (anonymous device cookie), keeping the latest HISTORY_KEEP. */
async function saveToHistory(req: RequestScope, result: SiteProbe['result'], domain: string) {
  const db = await getDb()
  const deviceId = await ensureDeviceId(req)
  await insertCheck(db).run({
    deviceId,
    url: result.url,
    domain,
    status: result.status,
    httpStatus: 'httpStatus' in result ? result.httpStatus : null,
    responseMs: result.responseMs,
    finalUrl: 'finalUrl' in result ? result.finalUrl : null,
    error: 'error' in result ? result.error : null,
    ...getRequestGeo(req.headers),
    now: new Date(),
  })
  await pruneHistory(db).run({ deviceId })
}

/**
 * Check, save and count one Is It Down check. `remember` keeps it in this browser's history (the
 * website); the app keeps its history on the device, so nothing is tied to a device on the server.
 */
export async function runSiteCheck(req: RequestScope, url: string, { remember }: { remember: boolean }): Promise<CheckResult> {
  const outcome = await probeSite(url, { fetcher: ownSiteFetcher(req) })
  // Saving and counting don't depend on each other: both run at once.
  const [domain] = await Promise.all([
    persist(req, outcome, remember).catch((e: unknown) => {
      // Saving is a bonus; the check result still goes back to the user.
      console.error('[is-it-down] failed to save check', e)
      return undefined
    }),
    outcome.valid ? recordUsage(req.headers, 'is-it-down', 'check', outcome.result.status) : undefined,
  ])
  return { ...outcome.result, domain }
}

/** This browser's most recent checks, one row per URL. */
export async function checkHistory(req: RequestScope): Promise<HistoryEntry[]> {
  const deviceId = readDeviceId(req)
  if (!deviceId) return []
  const latest = await recentChecks(await getDb()).all({ deviceId })
  return latest.map((r) => ({ url: r.url, status: r.status, checkedAt: new Date(r.checkedAt ?? 0).toISOString() }))
}

export async function clearCheckHistory(req: RequestScope): Promise<void> {
  const deviceId = readDeviceId(req)
  if (!deviceId) return
  await clearChecks(await getDb()).run({ deviceId })
  await recordUsage(req.headers, 'is-it-down', 'clear_history')
}
