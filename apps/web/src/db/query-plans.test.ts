import { createClient, type Client } from '@libsql/client'
import { readdirSync, readFileSync } from 'node:fs'
import { beforeAll, describe, expect, test } from 'bun:test'

/**
 * Query plans of the key queries (every query on a request path is answered from an
 * index, never a full scan). Same SQL shapes as the services, run with EXPLAIN QUERY PLAN on a
 * database migrated with the D1 migrations and some rows, so SQLite plans as it would live.
 */
let client: Client
beforeAll(async () => {
  client = createClient({ url: ':memory:' })
  for (const file of readdirSync('drizzle')
    .filter((f) => f.endsWith('.sql'))
    .sort()) {
    for (const statement of readFileSync(`drizzle/${file}`, 'utf8').split('--> statement-breakpoint')) {
      if (statement.trim()) await client.execute(statement)
    }
  }
  // Spread over many devices and domains, as live: with one value only, SQLite rightly prefers a scan.
  const devices = Array.from({ length: 20 }, (_, i) => `('d${i}', 0, 0)`)
  await client.execute(`insert into devices (id, created_at, last_seen_at) values ${devices.join(',')}`)
  const rows = Array.from(
    { length: 400 },
    (_, i) => `('d${i % 20}', 'u', 'site${i % 40}.com', 'up', 1, 'US', ${1_700_000_000_000 + i * 60_000})`,
  )
  await client.execute(
    `insert into site_checks (device_id, url, domain, status, response_ms, country, checked_at) values ${rows.join(',')}`,
  )
  const phones = Array.from({ length: 300 }, (_, i) => `('p${String(i).padStart(3, '0')}', 't${i}', 'en', 'android', 0, ${i * 1000})`)
  await client.execute(`insert into push_devices (id, token, locale, platform, created_at, seen_at) values ${phones.join(',')}`)
  const tickets = Array.from({ length: 300 }, (_, i) => `('k${i}', 'p${String(i).padStart(3, '0')}', ${i * 1000})`)
  await client.execute(`insert into push_tickets (id, device_id, sent_at) values ${tickets.join(',')}`)
  const states = Array.from({ length: 40 }, (_, i) => `('d${i % 20}', '${i < 20 ? 'thumbnail' : 'youtube'}', 'recent', '[]', 0)`)
  await client.execute(`insert into tool_state (device_id, tool, key, value, updated_at) values ${states.join(',')}`)
  await client.execute('analyze')
})

async function plan(sql: string): Promise<string> {
  const result = await client.execute(`explain query plan ${sql}`)
  return result.rows.map((r) => String(r.detail)).join(' | ')
}

const DOMAIN = "domain = 'site7.com'"
const SINCE = 'checked_at >= 1700000000000'

describe('query plans', () => {
  test("admin domain page: a domain's newest checks come from the index, without a sort", async () => {
    const p = await plan(`select * from site_checks where ${DOMAIN} order by checked_at desc limit 25`)
    expect(p).toContain('USING INDEX site_checks_domain_checked_idx (domain=?)')
    expect(p).not.toContain('TEMP B-TREE FOR ORDER BY')
  })

  test("admin domain page: the daily chart seeks the domain's date range", async () => {
    const p = await plan(
      `select strftime('%Y-%m-%d', checked_at / 1000, 'unixepoch'), status, count(*) from site_checks where ${DOMAIN} and ${SINCE} group by 1, status`,
    )
    expect(p).toContain('site_checks_domain_checked_idx (domain=? AND checked_at>?)')
  })

  test('admin domain page: first seen reads the index alone', async () => {
    expect(await plan(`select min(checked_at) from site_checks where ${DOMAIN}`)).toContain('COVERING INDEX site_checks_domain_checked_idx')
  })

  test("a device's history is read from its index", async () => {
    const p = await plan("select url, max(checked_at) from site_checks where device_id = 'd3' group by url order by 2 desc limit 8")
    expect(p).toContain('site_checks_device_checked_idx')
    expect(p).not.toMatch(/SCAN site_checks(?! USING)/)
  })

  test("Thumbnail: a device's Recent list (newest first inside it) is one primary-key lookup", async () => {
    const p = await plan("select value from tool_state where device_id = 'd3' and tool = 'thumbnail' and key = 'recent'")
    expect(p).toContain('USING INDEX sqlite_autoindex_tool_state_1 (device_id=? AND tool=? AND key=?)')
  })

  test('push cron: phones are paged by id from the primary key', async () => {
    const p = await plan("select id, token, locale from push_devices where id > 'p100' order by id limit 100")
    expect(p).toContain('USING INDEX sqlite_autoindex_push_devices_1 (id>?)')
    expect(p).not.toContain('TEMP B-TREE')
  })

  test('push cron: old phones are found from the seen_at index', async () => {
    expect(await plan('select id from push_devices where seen_at < 5000')).toContain('push_devices_seen_idx (seen_at<?)')
  })

  test('push cron: tickets waiting for a receipt come from the sent_at index', async () => {
    const p = await plan('select id, device_id from push_tickets where sent_at < 5000 order by sent_at desc limit 1000')
    expect(p).toContain('push_tickets_sent_idx (sent_at<?)')
    expect(p).not.toContain('TEMP B-TREE')
  })

  test('deleting a phone finds its tickets from their device index (the cascade)', async () => {
    expect(await plan("select id from push_tickets where device_id = 'p007'")).toContain('push_tickets_device_idx (device_id=?)')
  })
})
