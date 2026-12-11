import { eq } from 'drizzle-orm'
import { beforeAll, describe, expect, it, spyOn } from 'bun:test'
import type { Db } from '@/db'
import * as schema from '@/db/schema'
import { createTestDb } from '@/db/test-db'
import { consume } from './rate-limit-core'

// Real SQLite semantics (upsert + returning) on an in-memory libSQL database, migrated with the
// same SQL as D1.
let db: Db
beforeAll(async () => {
  db = await createTestDb()
})

const MIN = [{ limit: 3, windowSec: 60 }]
const at = (iso: string) => Date.parse(iso)

describe('consume (fixed-window rate limit)', () => {
  it('allows up to the limit, then blocks with a retry-after', async () => {
    const now = at('2026-01-01T10:00:15Z')
    const results = []
    for (let i = 0; i < 4; i++) results.push(await consume(db, 'test:a', MIN, now))
    expect(results.slice(0, 3).every((r) => r.success)).toBe(true)
    expect(results[2].remaining).toBe(0)
    // Blocked until the minute ends (10:01:00), 45 s later.
    expect(results[3]).toEqual({ success: false, limit: 3, remaining: 0, reset: at('2026-01-01T10:01:00Z') })
  })

  it('resets in the next window', async () => {
    expect((await consume(db, 'test:a', MIN, at('2026-01-01T10:01:00Z'))).success).toBe(true)
  })

  it('keeps keys independent', async () => {
    const now = at('2026-01-01T11:00:00Z')
    for (let i = 0; i < 3; i++) await consume(db, 'test:b', MIN, now)
    expect((await consume(db, 'test:b', MIN, now)).success).toBe(false)
    expect((await consume(db, 'test:c', MIN, now)).success).toBe(true)
  })

  it('enforces every rule: a daily cap blocks even when the minute window is fresh', async () => {
    const rules = [
      { limit: 5, windowSec: 60 },
      { limit: 6, windowSec: 86_400 },
    ]
    const results = []
    for (let m = 0; m < 4; m++) {
      const now = at(`2026-01-02T09:0${m}:00Z`)
      results.push(await consume(db, 'test:d', rules, now), await consume(db, 'test:d', rules, now))
    }
    expect(results.filter((r) => r.success)).toHaveLength(6)
    const blocked = results[6]
    expect(blocked.success).toBe(false)
    // Blocked by the daily window → the limit lifts when the day ends (midnight UTC).
    expect(blocked.reset).toBe(at('2026-01-03T00:00:00Z'))
  })

  it("counts a request's weight", async () => {
    const now = at('2026-01-04T08:00:00Z')
    expect((await consume(db, 'test:w', MIN, now, 3)).success).toBe(true)
    expect((await consume(db, 'test:w', MIN, now)).success).toBe(false)
  })

  it('cleanup never removes live windows, even with a clock far from the database clock', async () => {
    const random = spyOn(Math, 'random').mockReturnValue(0) // always run the cleanup
    try {
      const now = at('2026-01-03T12:00:00Z')
      for (let i = 0; i < 3; i++) await consume(db, 'test:e', MIN, now)
      expect((await consume(db, 'test:e', MIN, now)).success).toBe(false)
    } finally {
      random.mockRestore()
    }
  })

  it('cleanup deletes windows older than two days, and stores windows in milliseconds', async () => {
    await consume(db, 'test:old', MIN, at('2026-02-01T00:00:30Z'))
    const t = schema.rateLimits
    const stored = await db.select({ windowStart: t.windowStart }).from(t).where(eq(t.key, 'test:old:60'))
    expect(stored.map((r) => r.windowStart.toISOString())).toEqual(['2026-02-01T00:00:00.000Z'])

    const random = spyOn(Math, 'random').mockReturnValue(0)
    try {
      await consume(db, 'test:new', MIN, at('2026-02-04T00:00:00Z'))
    } finally {
      random.mockRestore()
    }
    expect(await db.select().from(t).where(eq(t.key, 'test:old:60'))).toEqual([])
    expect(await db.select().from(t).where(eq(t.key, 'test:new:60'))).toHaveLength(1)
  })
})
