/**
 * Microbench: the hottest queries as they were (a new Drizzle handle and a freshly built query on
 * every call) against the prepared statements that replaced them (src/db/prepared.ts), on an
 * in-memory SQLite database. Run from apps/web: `bun scripts/bench-prepared.ts`.
 *
 * SQLite's own work is the same both ways, so the difference is what D1 saves too: Worker CPU
 * spent in Drizzle per query. The time D1 itself takes is not in these numbers.
 */
import { and, eq, gt, sql } from 'drizzle-orm'
import { drizzle } from 'drizzle-orm/libsql'
import { createClient } from '@libsql/client'
import { readdirSync, readFileSync } from 'node:fs'
import { excluded } from '../src/db/prepared'
import * as schema from '../src/db/schema'

const client = createClient({ url: ':memory:' })
for (const file of readdirSync('drizzle')
  .filter((f) => f.endsWith('.sql'))
  .sort()) {
  for (const statement of readFileSync(`drizzle/${file}`, 'utf8').split('--> statement-breakpoint')) {
    if (statement.trim()) await client.execute(statement)
  }
}
const shared = drizzle(client, { schema })
const fresh = () => drizzle(client, { schema })
const ph = sql.placeholder
const { rateLimits: r, usageDaily: u, devices: d, toolState: t, adminSessions: s, admins: a } = schema

await shared.insert(d).values({ id: 'dev-1' })
await shared.insert(t).values({ deviceId: 'dev-1', tool: 'youtube', key: 'recent', value: ['x'] })
await shared.insert(a).values({ username: 'owner', passwordHash: 'x' })
await shared.insert(s).values({ id: 'sess', adminId: 1, expiresAt: new Date(Date.now() + 3_600_000) })

const prepared = {
  rate: shared
    .insert(r)
    .values({ key: ph('key'), windowStart: ph('windowStart'), count: ph('weight') })
    .onConflictDoUpdate({ target: [r.key, r.windowStart], set: { count: sql`${r.count} + ${excluded(r.count)}` } })
    .returning({ count: r.count })
    .prepare(),
  usage: shared
    .insert(u)
    .values({ day: ph('day'), tool: ph('tool'), event: ph('event'), dimension: ph('dimension'), count: 1 })
    .onConflictDoUpdate({ target: [u.day, u.tool, u.event, u.dimension], set: { count: sql`${u.count} + 1` } })
    .prepare(),
  device: shared
    .insert(d)
    .values({ id: ph('id'), createdAt: ph('now'), lastSeenAt: ph('now') })
    .onConflictDoUpdate({ target: d.id, set: { lastSeenAt: excluded(d.lastSeenAt) } })
    .prepare(),
  state: shared
    .select({ value: t.value })
    .from(t)
    .where(and(eq(t.deviceId, ph('deviceId')), eq(t.tool, ph('tool')), eq(t.key, ph('key'))))
    .prepare(),
  session: shared
    .select({ adminId: a.id, username: a.username, sessionId: s.id })
    .from(s)
    .innerJoin(a, eq(a.id, s.adminId))
    .where(and(eq(s.id, ph('id')), gt(s.expiresAt, ph('now'))))
    .prepare(),
}

const windowStart = new Date(Math.floor(Date.now() / 60_000) * 60_000)
const cases: { name: string; before: () => Promise<unknown>; after: () => Promise<unknown> }[] = [
  {
    name: 'rate-limit upsert',
    before: () =>
      fresh()
        .insert(r)
        .values({ key: 'k:60', windowStart, count: 1 })
        .onConflictDoUpdate({ target: [r.key, r.windowStart], set: { count: sql`${r.count} + ${1}` } })
        .returning({ count: r.count }),
    after: () => prepared.rate.get({ key: 'k:60', windowStart, weight: 1 }),
  },
  {
    name: 'usage counter upsert',
    before: () =>
      fresh()
        .insert(u)
        .values({ tool: 'qr', event: 'generate', dimension: '', count: 1 })
        .onConflictDoUpdate({ target: [u.day, u.tool, u.event, u.dimension], set: { count: sql`${u.count} + 1` } }),
    after: () => prepared.usage.run({ day: schema.todayUtc(), tool: 'qr', event: 'generate', dimension: '' }),
  },
  {
    name: 'device upsert',
    before: () =>
      fresh()
        .insert(d)
        .values({ id: 'dev-1' })
        .onConflictDoUpdate({ target: d.id, set: { lastSeenAt: new Date() } }),
    after: () => prepared.device.run({ id: 'dev-1', now: new Date() }),
  },
  {
    name: 'tool state read',
    before: () =>
      fresh()
        .select({ value: t.value })
        .from(t)
        .where(and(eq(t.deviceId, 'dev-1'), eq(t.tool, 'youtube'), eq(t.key, 'recent'))),
    after: () => prepared.state.get({ deviceId: 'dev-1', tool: 'youtube', key: 'recent' }),
  },
  {
    name: 'admin session read (join)',
    before: () =>
      fresh()
        .select({ adminId: a.id, username: a.username, sessionId: s.id })
        .from(s)
        .innerJoin(a, eq(a.id, s.adminId))
        .where(and(eq(s.id, 'sess'), gt(s.expiresAt, new Date()))),
    after: () => prepared.session.get({ id: 'sess', now: Date.now() }),
  },
]

const ROUNDS = 5
const RUNS = 4000

/** Median microseconds per call over ROUNDS rounds of RUNS calls, after a warm-up. */
async function measure(run: () => Promise<unknown>): Promise<number> {
  for (let i = 0; i < 500; i++) await run()
  const rounds: number[] = []
  for (let round = 0; round < ROUNDS; round++) {
    const start = performance.now()
    for (let i = 0; i < RUNS; i++) await run()
    rounds.push(((performance.now() - start) / RUNS) * 1000)
  }
  return rounds.sort((x, y) => x - y)[Math.floor(ROUNDS / 2)]
}

/** Drizzle's share alone: building the query (and a handle) without running it. */
async function buildOnly(): Promise<number> {
  const start = performance.now()
  for (let i = 0; i < RUNS * 5; i++) {
    fresh()
      .insert(r)
      .values({ key: 'k:60', windowStart, count: 1 })
      .onConflictDoUpdate({ target: [r.key, r.windowStart], set: { count: sql`${r.count} + ${1}` } })
      .returning({ count: r.count })
      .toSQL()
  }
  return ((performance.now() - start) / (RUNS * 5)) * 1000
}

console.log(`| Query | Before (µs/call) | Prepared (µs/call) | Saved |`)
console.log(`| --- | ---: | ---: | ---: |`)
for (const c of cases) {
  const before = await measure(c.before)
  const after = await measure(c.after)
  console.log(
    `| ${c.name} | ${before.toFixed(1)} | ${after.toFixed(1)} | ${(before - after).toFixed(1)} µs (${Math.round((1 - after / before) * 100)}%) |`,
  )
}
console.log(`\nBuilding the rate-limit upsert alone (new handle + query + SQL text): ${(await buildOnly()).toFixed(1)} µs`)
