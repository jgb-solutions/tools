import { lt, sql } from 'drizzle-orm'
import type { Db } from '@/db'
import { excluded, preparedFor } from '@/db/prepared'
import * as schema from '@/db/schema'

/**
 * Fixed-window rate limiting in the database (D1), shared by every server instance.
 * Each rule counts hits in its own window (e.g. per minute AND per day); a request is allowed only
 * if every rule is under its limit.
 */
export type RateRule = { limit: number; windowSec: number }

/**
 * Same shape as oRPC's RateLimitResult (@orpc/ratelimit), so the oRPC limiter can return it as is.
 * `reset`: when the limit lifts (ms since epoch); `limit`/`remaining` describe the tightest rule.
 */
export type RateResult = { success: boolean; limit: number; remaining: number; reset: number }

const t = schema.rateLimits

// The two queries every limited call runs, built once per database (src/db/prepared.ts).
const countHit = preparedFor((db: Db) =>
  db
    .insert(t)
    .values({ key: sql.placeholder('key'), windowStart: sql.placeholder('windowStart'), count: sql.placeholder('weight') })
    .onConflictDoUpdate({ target: [t.key, t.windowStart], set: { count: sql`${t.count} + ${excluded(t.count)}` } })
    .returning({ count: t.count })
    .prepare(),
)
// `before` is in milliseconds: placeholders in a where clause skip the column's Date encoder.
const deleteOldWindows = preparedFor((db: Db) =>
  db
    .delete(t)
    .where(lt(t.windowStart, sql.placeholder('before')))
    .prepare(),
)

export async function consume(db: Db, key: string, rules: readonly RateRule[], now = Date.now(), weight = 1): Promise<RateResult> {
  let blockedUntil = 0
  let tightest: Omit<RateResult, 'success'> | null = null

  // Each rule has its own row, so all the counts go to D1 at once rather than one after another.
  const counted = await Promise.all(
    rules.map(async (rule) => {
      const windowMs = rule.windowSec * 1000
      const windowStart = new Date(Math.floor(now / windowMs) * windowMs)
      const row = await countHit(db).get({ key: `${key}:${rule.windowSec}`, windowStart, weight })
      if (!row) throw new Error('rate limit upsert returned no row')
      return { rule, count: row.count, reset: windowStart.getTime() + windowMs }
    }),
  )

  for (const { rule, count: hits, reset } of counted) {
    const remaining = Math.max(0, rule.limit - hits)
    if (hits > rule.limit) blockedUntil = Math.max(blockedUntil, reset)
    if (!tightest || remaining < tightest.remaining) tightest = { limit: rule.limit, remaining, reset }
  }

  // Opportunistic cleanup of old windows (~1% of calls), so the table stays small without a cron.
  // Uses the same clock as the windows (`now`), so it never deletes windows that are still live.
  if (Math.random() < 0.01) {
    await deleteOldWindows(db).run({ before: now - 2 * 86_400_000 })
  }

  if (blockedUntil > 0) return { success: false, limit: tightest?.limit ?? 0, remaining: 0, reset: blockedUntil }
  return { success: true, limit: tightest?.limit ?? 0, remaining: tightest?.remaining ?? 0, reset: tightest?.reset ?? now }
}
