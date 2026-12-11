import { afterAll, afterEach, beforeAll, describe, expect, mock, setSystemTime, test } from 'bun:test'
import { eq } from 'drizzle-orm'
import type { SiteProbe } from '@jgb/core/outbound/is-it-down'
import type { Db } from '@/db'
import * as schema from '@/db/schema'
import { createTestDb } from '@/db/test-db'
import type { RequestScope } from './request'
import { restoreEnv, stubEnv } from './test-env'

/**
 * The services' prepared statements (src/db/prepared.ts), run through the services themselves on a
 * real SQLite database. Prepared statements are built once, so these tests move the clock between
 * calls: a time or day frozen at build time (a column's $defaultFn) would show up here.
 */

let db: Db
let probe: SiteProbe
await mock.module('@/db', () => ({ getDb: async () => db, schema }))
await mock.module('@jgb/core/outbound/is-it-down', () => ({ probeSite: async () => probe }))

const { recordUsage } = await import('./record-usage')
const { ensureDeviceId } = await import('./device')
const { readToolState, writeToolState } = await import('./tool-state')
const recent = await import('./recent-thumbnails.server')
const { checkHistory, clearCheckHistory, runSiteCheck } = await import('./check-site.server')
const { adminLogin, getAccountInfo, changePassword } = await import('./admin/auth')
const { readSession, endOtherSessions, loginBlocked, recordFailure } = await import('./admin/session')

beforeAll(async () => {
  db = await createTestDb()
})
afterEach(() => {
  setSystemTime()
  restoreEnv()
})
afterAll(() => {
  mock.restore()
})

const GEO = { 'x-jgb-country': 'US', 'x-jgb-region': 'CA' }
const scope = (headers: Record<string, string> = {}): RequestScope => ({
  headers: new Headers(headers),
  resHeaders: new Headers(),
  ip: '203.0.113.9',
})
/** A scope that sends back the cookies an earlier response set. */
const withCookiesFrom = (res: Headers | undefined, headers: Record<string, string> = {}): RequestScope => {
  const cookie = (res?.getSetCookie() ?? []).map((c) => c.split(';')[0]).join('; ')
  return scope({ ...headers, cookie })
}

describe('usage counters', () => {
  test('count per day, the day taken at call time', async () => {
    setSystemTime(new Date('2026-03-01T23:59:00Z'))
    await recordUsage(new Headers(GEO), 'is-it-down', 'check', 'up')
    await recordUsage(new Headers(GEO), 'is-it-down', 'check', 'up')
    setSystemTime(new Date('2026-03-02T00:01:00Z'))
    await recordUsage(new Headers(GEO), 'is-it-down', 'check', 'up')

    const u = schema.usageDaily
    const rows = await db.select({ day: u.day, count: u.count }).from(u).where(eq(u.tool, 'is-it-down')).orderBy(u.day)
    expect(rows).toEqual([
      { day: '2026-03-01', count: 2 },
      { day: '2026-03-02', count: 1 },
    ])
    const g = schema.usageGeoDaily
    const places = await db.select({ day: g.day, country: g.country, region: g.region, count: g.count }).from(g).orderBy(g.day)
    expect(places).toEqual([
      { day: '2026-03-01', country: 'US', region: 'CA', count: 2 },
      { day: '2026-03-02', country: 'US', region: 'CA', count: 1 },
    ])
  })
})

describe('devices and tool state', () => {
  test('a device keeps its first-seen time and moves its last-seen time', async () => {
    setSystemTime(new Date('2026-03-01T10:00:00Z'))
    const first = scope()
    const id = await ensureDeviceId(first)
    setSystemTime(new Date('2026-03-05T10:00:00Z'))
    expect(await ensureDeviceId(withCookiesFrom(first.resHeaders))).toBe(id)

    const [row] = await db.select().from(schema.devices).where(eq(schema.devices.id, id))
    expect(row.createdAt.toISOString()).toBe('2026-03-01T10:00:00.000Z')
    expect(row.lastSeenAt.toISOString()).toBe('2026-03-05T10:00:00.000Z')
  })

  test('state is read back as JSON, and a second write replaces it', async () => {
    const id = await ensureDeviceId(scope())
    expect(await readToolState(id, 'youtube', 'recent')).toBeNull()
    setSystemTime(new Date('2026-03-01T10:00:00Z'))
    await writeToolState(id, 'youtube', 'recent', ['a'])
    setSystemTime(new Date('2026-03-02T10:00:00Z'))
    await writeToolState(id, 'youtube', 'recent', ['b', 'c'])
    expect(await readToolState(id, 'youtube', 'recent')).toEqual(['b', 'c'])
    expect(await readToolState(id, 'youtube', 'other')).toBeNull()
    const [row] = await db.select().from(schema.toolState).where(eq(schema.toolState.deviceId, id))
    expect(row.updatedAt.toISOString()).toBe('2026-03-02T10:00:00.000Z')
  })
})

describe('Is It Down', () => {
  const result = (status: 'up' | 'down', url = 'https://www.example.com/'): SiteProbe => ({
    result: { status, url, finalUrl: url, httpStatus: status === 'up' ? 200 : 503, responseMs: 120 },
    valid: true,
    reached: true,
  })

  test('domain stats count checks and keep the last time the site was down', async () => {
    setSystemTime(new Date('2026-03-01T10:00:00Z'))
    probe = result('up')
    expect((await runSiteCheck(scope(), 'example.com', { remember: false })).domain).toEqual({
      checks: 1,
      upPercent: 100,
      lastDownAt: null,
    })
    setSystemTime(new Date('2026-03-01T11:00:00Z'))
    probe = result('down')
    await runSiteCheck(scope(), 'example.com', { remember: false })
    setSystemTime(new Date('2026-03-01T12:00:00Z'))
    probe = result('up')
    const third = await runSiteCheck(scope(), 'example.com', { remember: false })
    expect(third.domain).toEqual({ checks: 3, upPercent: 67, lastDownAt: '2026-03-01T11:00:00.000Z' })

    const [row] = await db.select().from(schema.domainStats).where(eq(schema.domainStats.domain, 'example.com'))
    expect(row).toMatchObject({ checks: 3, upCount: 2, downCount: 1, lastStatus: 'up', lastHttpStatus: 200 })
    expect(row.lastCheckedAt.toISOString()).toBe('2026-03-01T12:00:00.000Z')
  })

  test('history keeps the newest 50 checks per device, lists the latest per URL, and clears', async () => {
    const first = scope(GEO)
    probe = result('up', 'https://a.example/')
    setSystemTime(new Date('2026-03-02T00:00:00Z'))
    await runSiteCheck(first, 'a.example', { remember: true })
    const again = withCookiesFrom(first.resHeaders, GEO)
    for (let i = 1; i < 52; i++) {
      setSystemTime(new Date(Date.parse('2026-03-02T00:00:00Z') + i * 60_000))
      probe = result(i === 51 ? 'down' : 'up', i % 2 ? 'https://b.example/' : 'https://a.example/')
      await runSiteCheck(again, 'x', { remember: true })
    }
    const deviceId = (await db.select().from(schema.devices)).at(-1)?.id ?? ''
    const rows = await db.select().from(schema.siteChecks).where(eq(schema.siteChecks.deviceId, deviceId))
    expect(rows).toHaveLength(50)
    expect(rows.every((r) => r.country === 'US' && r.region === 'CA')).toBe(true)
    expect(Math.min(...rows.map((r) => r.checkedAt.getTime()))).toBe(Date.parse('2026-03-02T00:02:00Z'))

    expect(await checkHistory(again)).toEqual([
      { url: 'https://b.example/', status: 'down', checkedAt: '2026-03-02T00:51:00.000Z' },
      { url: 'https://a.example/', status: 'up', checkedAt: '2026-03-02T00:50:00.000Z' },
    ])
    await clearCheckHistory(again)
    expect(await checkHistory(again)).toEqual([])
  })
})

describe('admin sign-in', () => {
  test('first admin from the environment, sessions, account and password change', async () => {
    stubEnv('ADMIN_PASSWORD_PEPPER', 'p'.repeat(40))
    stubEnv('ADMIN_USERNAME', 'owner')
    stubEnv('ADMIN_PASSWORD', 'first-Password-123')
    setSystemTime(new Date('2026-03-01T10:00:00Z'))

    const login = scope()
    expect(await adminLogin(login, { username: 'owner', password: 'first-Password-123' })).toEqual({ ok: true })
    const signedIn = withCookiesFrom(login.resHeaders)
    const session = await readSession(signedIn)
    expect(session?.username).toBe('owner')
    if (!session) return

    // A second session, then the account page sees it.
    setSystemTime(new Date('2026-03-01T11:00:00Z'))
    expect(await adminLogin(scope(), { username: 'owner', password: 'first-Password-123' })).toEqual({ ok: true })
    const account = await getAccountInfo(session)
    expect(account).toMatchObject({ username: 'owner', otherSessions: 1, lastLoginAt: '2026-03-01T11:00:00.000Z' })
    expect(account.createdAt).toBe('2026-03-01T10:00:00.000Z')

    setSystemTime(new Date('2026-03-01T12:00:00Z'))
    const changed = await changePassword(signedIn, session, { currentPassword: 'first-Password-123', newPassword: 'second-Pa55word-xyz' })
    expect(changed).toEqual({ ok: true, signedOut: 1 })
    expect((await getAccountInfo(session)).passwordChangedAt).toBe('2026-03-01T12:00:00.000Z')
    expect(await endOtherSessions(session.adminId, session.sessionId)).toBe(0)

    // Sessions expire after 12 hours.
    setSystemTime(new Date('2026-03-01T22:30:00Z'))
    expect(await readSession(signedIn)).toBeNull()
  })

  test('five failures within 15 minutes block, and they age out', async () => {
    stubEnv('ADMIN_PASSWORD_PEPPER', 'p'.repeat(40))
    const req: RequestScope = { headers: new Headers(), ip: '198.51.100.7' }
    setSystemTime(new Date('2026-03-03T10:00:00Z'))
    for (let i = 0; i < 5; i++) await recordFailure(req)
    expect(await loginBlocked(req)).toBe(true)
    setSystemTime(new Date('2026-03-03T10:16:00Z'))
    expect(await loginBlocked(req)).toBe(false)
  })
})

describe('Recent thumbnails (every site)', () => {
  test('an old YouTube-only list is read as YouTube entries, then moved over on the first save', async () => {
    const first = scope()
    const id = await ensureDeviceId(first)
    const req = withCookiesFrom(first.resHeaders)
    await writeToolState(id, 'youtube', 'recent', [{ id: 'dQw4w9WgXcQ', title: 'Old', channel: 'Chan', at: '2026-03-01T10:00:00.000Z' }])
    expect(await recent.recentThumbnails(req)).toEqual([
      {
        site: 'youtube',
        id: 'dQw4w9WgXcQ',
        link: 'https://www.youtube.com/watch?v=dQw4w9WgXcQ',
        title: 'Old',
        author: 'Chan',
        at: '2026-03-01T10:00:00.000Z',
      },
    ])

    setSystemTime(new Date('2026-03-02T10:00:00Z'))
    const list = await recent.saveRecentThumbnail(req, { link: 'https://vimeo.com/76979871?share=copy', title: 'Clip', author: 'Someone' })
    expect(list.map((e) => [e.site, e.link])).toEqual([
      ['vimeo', 'https://vimeo.com/76979871'],
      ['youtube', 'https://www.youtube.com/watch?v=dQw4w9WgXcQ'],
    ])
    expect(await readToolState(id, 'youtube', 'recent')).toEqual([])
    // The released app's procedures see only the YouTube entries, in their old shape.
    expect(await recent.recentVideos(req)).toEqual([{ id: 'dQw4w9WgXcQ', title: 'Old', channel: 'Chan', at: '2026-03-01T10:00:00.000Z' }])
  })

  test('newest first, de-duplicated by link, capped at 12; unsupported links and clearing', async () => {
    const first = scope()
    await ensureDeviceId(first)
    const req = withCookiesFrom(first.resHeaders)
    for (let i = 0; i < 13; i++)
      await recent.saveRecentThumbnail(req, { link: `https://streamable.com/clip${i}`, title: null, author: null })
    let list = await recent.saveRecentThumbnail(req, { link: 'https://streamable.com/clip5', title: 'Again', author: null })
    expect(list).toHaveLength(12)
    expect(list[0]).toMatchObject({ site: 'streamable', id: 'clip5', title: 'Again' })
    expect(list.filter((e) => e.id === 'clip5')).toHaveLength(1)

    list = await recent.saveRecentThumbnail(req, { link: 'https://example.com/not-a-video', title: 'x', author: null })
    expect(list).toHaveLength(12)

    await recent.clearRecentThumbnails(req)
    expect(await recent.recentThumbnails(req)).toEqual([])
    expect(await recent.recentThumbnails(scope())).toEqual([])
  })
})
