import { sql } from 'drizzle-orm'
import { getDb, schema, type Db } from '@/db'
import { preparedFor } from '@/db/prepared'
import { todayUtc } from '@/db/schema'
import { isToolUse, isValidUsageEvent } from '@jgb/core/usage-events'
import { getRequestGeo } from './geo'

// Server-only. Location (country/region only) comes from the request's headers.

const u = schema.usageDaily
const g = schema.usageGeoDaily

// Built once per database (src/db/prepared.ts). `day` is passed in: a column default would be frozen.
const countEvent = preparedFor((db: Db) =>
  db
    .insert(u)
    .values({
      day: sql.placeholder('day'),
      tool: sql.placeholder('tool'),
      event: sql.placeholder('event'),
      dimension: sql.placeholder('dimension'),
      count: 1,
    })
    .onConflictDoUpdate({ target: [u.day, u.tool, u.event, u.dimension], set: { count: sql`${u.count} + 1` } })
    .prepare(),
)
const countPlace = preparedFor((db: Db) =>
  db
    .insert(g)
    .values({
      day: sql.placeholder('day'),
      tool: sql.placeholder('tool'),
      country: sql.placeholder('country'),
      region: sql.placeholder('region'),
      count: 1,
    })
    .onConflictDoUpdate({ target: [g.day, g.tool, g.country, g.region], set: { count: sql`${g.count} + 1` } })
    .prepare(),
)

/** Increment today's counter for a tool event. Failures are logged, never surfaced to users. */
export async function recordUsage(headers: Headers, tool: string, event: string, dimension = '') {
  if (!isValidUsageEvent(tool, event, dimension)) return
  try {
    const db = await getDb()
    const day = todayUtc()
    // Tool uses are also counted by approximate location ('' = unknown). The two counters are
    // independent, so they go to D1 together.
    const { country, region } = getRequestGeo(headers)
    await Promise.all([
      countEvent(db).run({ day, tool, event, dimension }),
      isToolUse(tool, event) ? countPlace(db).run({ day, tool, country: country ?? '', region: region ?? '' }) : undefined,
    ])
  } catch (e) {
    console.error('[usage] failed to record', tool, event, e)
  }
}
