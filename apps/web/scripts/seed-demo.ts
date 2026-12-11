/**
 * Fill the LOCAL D1 dev database (.wrangler/state) with ~90 days of realistic demo data, for
 * designing and testing the admin panel. Uses wrangler's local bindings only: it can't reach the
 * real database.
 *
 *   bun run db:seed-demo          # migrates and seeds the local database
 *   bun run dev:demo              # dev server on it
 */
import { getPlatformProxy } from 'wrangler'
import { getTableColumns } from 'drizzle-orm'
import { drizzle } from 'drizzle-orm/d1'
import type { SQLiteTable } from 'drizzle-orm/sqlite-core'
import * as schema from '../src/db/schema'

const { env, dispose } = await getPlatformProxy<{ DB: D1Database }>()
const db = drizzle(env.DB, { schema })

/** D1 takes at most 100 values per query: insert in batches that stay under it. */
async function insertAll<T extends SQLiteTable>(table: T, rows: T['$inferInsert'][]) {
  if (rows.length === 0) return
  // Every column counts (defaults too), not just the ones given.
  const size = Math.max(1, Math.floor(100 / Object.keys(getTableColumns(table)).length))
  for (let i = 0; i < rows.length; i += size) await db.insert(table).values(rows.slice(i, i + size))
}

// Deterministic pseudo-random numbers so every seed looks the same.
let seed = 42
const rand = () => (seed = (seed * 1664525 + 1013904223) % 2 ** 32) / 2 ** 32
type Weighted<T> = readonly (readonly [T, number])[]
const pick = <T>(items: Weighted<T>): T => {
  const total = items.reduce((s, [, w]) => s + w, 0)
  let r = rand() * total
  for (const [v, w] of items) if ((r -= w) <= 0) return v
  return items[items.length - 1][0]
}

const DAYS = 90
const LOCATIONS: Weighted<readonly [string | null, string | null]> = [
  [['HT', 'OU'], 30],
  [['HT', 'NO'], 6],
  [['HT', 'AR'], 5],
  [['US', 'FL'], 14],
  [['US', 'NY'], 10],
  [['US', 'MA'], 5],
  [['CA', 'QC'], 7],
  [['FR', 'IDF'], 6],
  [['DO', '01'], 4],
  [['BR', 'SP'], 3],
  [['GB', 'ENG'], 3],
  [['MX', 'CMX'], 2],
  [[null, null], 4],
]
const DOMAINS = [
  ['google.com', 18, 0],
  ['facebook.com', 14, 0.01],
  ['whatsapp.com', 12, 0.01],
  ['youtube.com', 11, 0],
  ['instagram.com', 9, 0.02],
  ['digicelgroup.com', 8, 0.08],
  ['natcom.com.ht', 7, 0.15],
  ['moncash.com', 7, 0.1],
  ['github.com', 6, 0],
  ['netflix.com', 5, 0.01],
  ['chatgpt.com', 5, 0.03],
  ['x.com', 4, 0.04],
  ['tiktok.com', 4, 0.01],
  ['unibank.ht', 4, 0.12],
  ['sogebank.com', 3, 0.1],
  ['lenouvelliste.com', 3, 0.06],
  ['canva.com', 2, 0.01],
  ['zoom.us', 2, 0.02],
  ['amazon.com', 2, 0],
  ['old-shop.example', 1, 0.9],
] as const
const QR_KINDS: Weighted<string> = [
  ['url', 40],
  ['wifi', 18],
  ['whatsapp', 16],
  ['text', 8],
  ['contact', 8],
  ['email', 5],
  ['phone', 5],
]
const YT_SIZES: Weighted<string> = [
  ['maxresdefault', 55],
  ['sddefault', 15],
  ['hqdefault', 20],
  ['mqdefault', 7],
  ['default', 3],
]
const PLATFORMS: Weighted<string> = [
  ['whatsapp', 62],
  ['telegram', 9],
  ['signal', 5],
  ['sms', 16],
  ['viber', 8],
]

const day = (offset: number) => new Date(Date.now() - offset * 86400_000)
const iso = (d: Date) => d.toISOString().slice(0, 10)

console.log('Clearing demo tables…')
for (const table of [schema.siteChecks, schema.toolState, schema.domainStats, schema.usageDaily, schema.usageGeoDaily, schema.devices]) {
  await db.delete(table)
}

const devices = Array.from({ length: 140 }, () => crypto.randomUUID())
await insertAll(
  schema.devices,
  devices.map((id) => ({ id })),
)

const usage = new Map<string, number>()
const geo = new Map<string, number>()
const bump = (m: Map<string, number>, k: string, n = 1) => m.set(k, (m.get(k) ?? 0) + n)
const checks: (typeof schema.siteChecks.$inferInsert)[] = []

for (let offset = DAYS - 1; offset >= 0; offset--) {
  const date = day(offset)
  const growth = 0.5 + (DAYS - offset) / DAYS // traffic grows over time
  const weekday = [0.7, 1, 1.05, 1.1, 1.05, 1, 0.8][date.getUTCDay()]
  const scale = growth * weekday

  // Text Anyone
  const textUses = Math.round((18 + rand() * 14) * scale)
  for (let i = 0; i < textUses; i++) {
    const platform = pick(PLATFORMS)
    const event = rand() < 0.78 ? 'open_chat' : 'copy_link'
    const [country, region] = pick(LOCATIONS)
    bump(usage, `${iso(date)}|text|${event}|${platform}`)
    bump(geo, `${iso(date)}|text|${country ?? ''}|${region ?? ''}`)
  }

  // QR Code Generator
  const qrUses = Math.round((6 + rand() * 7) * scale)
  for (let i = 0; i < qrUses; i++) {
    const kind = pick(QR_KINDS)
    const event = rand() < 0.82 ? 'download' : 'copy'
    const [country, region] = pick(LOCATIONS)
    bump(usage, `${iso(date)}|qr|${event}|${kind}`)
    bump(geo, `${iso(date)}|qr|${country ?? ''}|${region ?? ''}`)
  }

  // Thumbnail (YouTube)
  const ytLookups = Math.round((8 + rand() * 8) * scale)
  for (let i = 0; i < ytLookups; i++) {
    const [country, region] = pick(LOCATIONS)
    bump(usage, `${iso(date)}|youtube|lookup|`)
    bump(geo, `${iso(date)}|youtube|${country ?? ''}|${region ?? ''}`)
    if (rand() < 0.7) bump(usage, `${iso(date)}|youtube|download|${pick(YT_SIZES)}`)
  }

  // Password Generator (copies by mode)
  const pwUses = Math.round((7 + rand() * 6) * scale)
  for (let i = 0; i < pwUses; i++) {
    const [country, region] = pick(LOCATIONS)
    bump(usage, `${iso(date)}|password|copy|${rand() < 0.72 ? 'password' : 'passphrase'}`)
    bump(geo, `${iso(date)}|password|${country ?? ''}|${region ?? ''}`)
  }

  // What's My IP (lookups; some copy the address)
  const ipUses = Math.round((9 + rand() * 8) * scale)
  for (let i = 0; i < ipUses; i++) {
    const [country, region] = pick(LOCATIONS)
    bump(usage, `${iso(date)}|ip|lookup|`)
    bump(geo, `${iso(date)}|ip|${country ?? ''}|${region ?? ''}`)
    if (rand() < 0.35) bump(usage, `${iso(date)}|ip|copy|`)
  }

  // Image Compressor (batches by output format; some download a ZIP)
  const imgUses = Math.round((4 + rand() * 5) * scale)
  for (let i = 0; i < imgUses; i++) {
    const [country, region] = pick(LOCATIONS)
    bump(
      usage,
      `${iso(date)}|image|compress|${pick<string>([
        ['webp', 45],
        ['jpeg', 40],
        ['png', 15],
      ])}`,
    )
    bump(geo, `${iso(date)}|image|${country ?? ''}|${region ?? ''}`)
    if (rand() < 0.25) bump(usage, `${iso(date)}|image|download_zip|`)
  }

  // Link Preview Checker (checks by verdict)
  const lpUses = Math.round((3 + rand() * 4) * scale)
  for (let i = 0; i < lpUses; i++) {
    const [country, region] = pick(LOCATIONS)
    bump(
      usage,
      `${iso(date)}|link-preview|check|${pick<string>([
        ['ok', 35],
        ['warnings', 45],
        ['error', 20],
      ])}`,
    )
    bump(geo, `${iso(date)}|link-preview|${country ?? ''}|${region ?? ''}`)
  }

  // Is It Down (outage spike for natcom.com.ht ~12 days ago)
  const checkCount = Math.round((10 + rand() * 9) * scale)
  for (let i = 0; i < checkCount; i++) {
    const [domain, , baseFail] = pick<(typeof DOMAINS)[number]>(DOMAINS.map((d) => [d, d[1]] as const))
    const outage = domain === 'natcom.com.ht' && offset >= 11 && offset <= 12
    const fail = outage ? 0.85 : baseFail
    const status: 'up' | 'down' | 'unreachable' = rand() < fail ? (rand() < 0.5 ? 'down' : 'unreachable') : 'up'
    const [country, region] = pick(LOCATIONS)
    const at = new Date(date.getTime() - rand() * 86400_000 * 0.9)
    const responseMs = status === 'unreachable' ? 10_000 : Math.round(120 + rand() * 500 + (domain.endsWith('.ht') ? 400 : 0))
    checks.push({
      deviceId: devices[Math.floor(rand() * devices.length)],
      url: `https://${domain}/`,
      domain,
      status,
      httpStatus:
        status === 'up'
          ? 200
          : status === 'down'
            ? pick<number>([
                [500, 3],
                [502, 2],
                [503, 3],
              ])
            : null,
      responseMs,
      finalUrl: status === 'unreachable' ? null : `https://${domain}/`,
      error:
        status === 'unreachable'
          ? pick<string>([
              ['No response within 10s.', 3],
              ['Connection refused.', 1],
            ])
          : null,
      country,
      region,
      checkedAt: at,
    })
    bump(usage, `${iso(date)}|is-it-down|check|${status}`)
    bump(geo, `${iso(date)}|is-it-down|${country ?? ''}|${region ?? ''}`)
  }
}

console.log(`Inserting ${checks.length} checks…`)
await insertAll(schema.siteChecks, checks)

await insertAll(
  schema.usageDaily,
  [...usage].map(([k, count]) => {
    const [d, tool, event, dimension] = k.split('|')
    return { day: d, tool, event, dimension, count }
  }),
)
await insertAll(
  schema.usageGeoDaily,
  [...geo].map(([k, count]) => {
    const [d, tool, country, region] = k.split('|')
    return { day: d, tool, country, region, count }
  }),
)

// Domain stats derived from the checks so everything agrees.
const stats = new Map<string, typeof schema.domainStats.$inferInsert>()
for (const c of [...checks].sort((x, y) => +(x.checkedAt ?? 0) - +(y.checkedAt ?? 0))) {
  const s = stats.get(c.domain) ?? { domain: c.domain, checks: 0, upCount: 0, downCount: 0, lastStatus: c.status, lastDownAt: null }
  s.checks = (s.checks ?? 0) + 1
  if (c.status === 'up') s.upCount = (s.upCount ?? 0) + 1
  else {
    s.downCount = (s.downCount ?? 0) + 1
    s.lastDownAt = c.checkedAt
  }
  s.lastStatus = c.status
  s.lastHttpStatus = c.httpStatus
  s.lastResponseMs = c.responseMs
  s.lastCheckedAt = c.checkedAt
  stats.set(c.domain, s)
}
await insertAll(schema.domainStats, [...stats.values()])

console.log(`Done: ${devices.length} devices, ${checks.length} checks, ${usage.size} usage rows, ${geo.size} geo rows.`)
await dispose()
