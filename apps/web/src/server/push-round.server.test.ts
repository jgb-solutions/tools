import type { Announcement } from '@jgb/core/announcements'
import { beforeEach, describe, expect, it, spyOn } from 'bun:test'
import type { Db } from '@/db'
import * as schema from '@/db/schema'
import { createTestDb } from '@/db/test-db'
import { type ExpoMessage, type ExpoPush, type ExpoReceipt, type ExpoTicket, runPushRound } from './push-round.server'
import { pushDeviceId, registerPushDevice, unregisterPushDevice } from './push.server'

let db: Db
beforeEach(async () => {
  db = await createTestDb()
})

const DAY = 86_400_000
const NOW = Date.parse('2026-12-20T15:00:00Z')
const token = (n: number) => `ExponentPushToken[token${String(n).padStart(6, '0')}]`

/** A fake Expo: records what was sent; `gone` tokens fail as DeviceNotRegistered. */
function fakeExpo(opts: { gone?: string[]; receipts?: Record<string, ExpoReceipt> } = {}) {
  const sent: ExpoMessage[][] = []
  const asked: string[][] = []
  let n = 0
  const expo: ExpoPush = {
    async send(messages) {
      sent.push(messages)
      return messages.map((m): ExpoTicket =>
        opts.gone?.includes(m.to) ? { status: 'error', details: { error: 'DeviceNotRegistered' } } : { status: 'ok', id: `ticket-${n++}` },
      )
    },
    async receipts(ids) {
      asked.push(ids)
      return opts.receipts ?? {}
    },
  }
  return { expo, sent, asked }
}

const PROOFREADER: Announcement = { id: 'tool:proofreader', date: '2026-12-18', kind: 'tool', tool: 'proofreader' }
const SPANISH: Announcement = { id: 'language:es', date: '2026-12-19', kind: 'language', locale: 'es' }

describe('push devices', () => {
  it('registers a phone once, keeping the newest language', async () => {
    await registerPushDevice(db, { token: token(1), locale: 'en', platform: 'android' }, new Date(NOW - DAY))
    await registerPushDevice(db, { token: token(1), locale: 'fr', platform: 'android' }, new Date(NOW))
    const rows = await db.select().from(schema.pushDevices)
    expect(rows).toHaveLength(1)
    expect(rows[0]).toMatchObject({ id: pushDeviceId(token(1)), locale: 'fr', createdAt: new Date(NOW - DAY), seenAt: new Date(NOW) })
  })

  it('forgets a phone that turns notes off', async () => {
    await registerPushDevice(db, { token: token(1), locale: 'en', platform: 'android' })
    await unregisterPushDevice(db, token(1))
    expect(await db.select().from(schema.pushDevices)).toHaveLength(0)
  })
})

describe('runPushRound', () => {
  it('sends nothing when nothing shipped', async () => {
    await registerPushDevice(db, { token: token(1), locale: 'en', platform: 'android' }, new Date(NOW))
    const { expo, sent } = fakeExpo()
    const result = await runPushRound(db, expo, { now: NOW, announcements: [] })
    expect(sent).toHaveLength(0)
    expect(result.announced).toEqual([])
  })

  it('sends one note per phone in its language, then waits a week', async () => {
    await registerPushDevice(db, { token: token(1), locale: 'en', platform: 'android' }, new Date(NOW))
    await registerPushDevice(db, { token: token(2), locale: 'fr', platform: 'android' }, new Date(NOW))
    const { expo, sent } = fakeExpo()

    const first = await runPushRound(db, expo, { now: NOW, announcements: [PROOFREADER] })
    expect(first).toMatchObject({ sent: 2, announced: ['tool:proofreader'] })
    const byToken = Object.fromEntries(sent.flat().map((m) => [m.to, m]))
    expect(byToken[token(1)]).toMatchObject({ title: 'New in Tools: Proofreader', data: { url: '/proofreader' }, channelId: 'news' })
    expect(byToken[token(2)]?.title).toStartWith('Nouveau dans Tools')
    expect(await db.select().from(schema.pushTickets)).toHaveLength(2)

    // Spanish ships the next day: it waits for the week to pass, then goes out alone.
    const announcements = [PROOFREADER, SPANISH]
    expect((await runPushRound(db, expo, { now: NOW + DAY, announcements })).announced).toEqual([])
    const later = await runPushRound(db, expo, { now: NOW + 7 * DAY, announcements })
    expect(later.announced).toEqual(['language:es'])
    expect(sent.at(-1)?.find((m) => m.to === token(1))).toMatchObject({ title: 'Tools now speaks Spanish', data: { url: '/language' } })
  })

  it('lists several things in one note', async () => {
    await registerPushDevice(db, { token: token(1), locale: 'en', platform: 'android' }, new Date(NOW))
    const { expo, sent } = fakeExpo()
    await runPushRound(db, expo, { now: NOW, announcements: [PROOFREADER, SPANISH] })
    expect(sent[0]?.[0]).toMatchObject({ title: 'New in Tools', body: 'Proofreader, Spanish', data: { url: '/' } })
  })

  it('pages through every phone, 100 per request', async () => {
    for (let i = 0; i < 230; i++) await registerPushDevice(db, { token: token(i), locale: 'en', platform: 'android' }, new Date(NOW))
    const { expo, sent } = fakeExpo()
    const result = await runPushRound(db, expo, { now: NOW, announcements: [PROOFREADER] })
    expect(sent.map((s) => s.length)).toEqual([100, 100, 30])
    expect(new Set(sent.flat().map((m) => m.to)).size).toBe(230)
    expect(result.sent).toBe(230)
    expect(await db.select().from(schema.pushTickets)).toHaveLength(230)
  })

  it('forgets phones Expo says are gone, at send time and from receipts', async () => {
    for (const n of [1, 2, 3]) await registerPushDevice(db, { token: token(n), locale: 'en', platform: 'android' }, new Date(NOW))
    const first = fakeExpo({ gone: [token(3)] })
    await runPushRound(db, first.expo, { now: NOW, announcements: [PROOFREADER] })
    expect(await db.select().from(schema.pushDevices)).toHaveLength(2)

    // The next day: one ticket's receipt says the phone is gone.
    const tickets = await db.select().from(schema.pushTickets)
    const goneTicket = tickets.find((t) => t.deviceId === pushDeviceId(token(2)))!
    const next = fakeExpo({ receipts: { [goneTicket.id]: { status: 'error', details: { error: 'DeviceNotRegistered' } } } })
    const result = await runPushRound(db, next.expo, { now: NOW + DAY, announcements: [PROOFREADER] })
    expect(next.asked.flat().sort()).toEqual(tickets.map((t) => t.id).sort())
    expect(result).toMatchObject({ checkedReceipts: 2, removedDevices: 1 })
    expect((await db.select().from(schema.pushDevices)).map((d) => d.id)).toEqual([pushDeviceId(token(1))])
    expect(await db.select().from(schema.pushTickets)).toHaveLength(0)
  })

  it('forgets phones not seen for 180 days', async () => {
    await registerPushDevice(db, { token: token(1), locale: 'en', platform: 'android' }, new Date(NOW - 181 * DAY))
    await registerPushDevice(db, { token: token(2), locale: 'en', platform: 'android' }, new Date(NOW - 10 * DAY))
    const { expo } = fakeExpo()
    expect((await runPushRound(db, expo, { now: NOW, announcements: [] })).removedDevices).toBe(1)
  })

  it('carries an unfinished round on in the next run, before anything new', async () => {
    for (let i = 0; i < 230; i++) await registerPushDevice(db, { token: token(i), locale: 'en', platform: 'android' }, new Date(NOW))
    const error = spyOn(console, 'error').mockImplementation(() => {})
    const { expo, sent } = fakeExpo()
    // A budget that pays for one page only.
    const first = await runPushRound(db, expo, { now: NOW, announcements: [PROOFREADER], subrequests: 15 })
    expect(first).toMatchObject({ sent: 100, unfinished: true, announced: ['tool:proofreader'] })
    expect(error).toHaveBeenCalledTimes(1)
    error.mockRestore()

    // A week later Spanish is due too, but the unfinished round goes first, alone.
    const second = await runPushRound(db, expo, { now: NOW + 8 * DAY, announcements: [PROOFREADER, SPANISH] })
    expect(second).toMatchObject({ sent: 130, unfinished: false, announced: ['tool:proofreader'] })
    expect(sent.map((s) => s.length)).toEqual([100, 100, 30])
    expect(new Set(sent.flat().map((m) => m.to)).size).toBe(230)
    expect(sent.flat().every((m) => m.title === 'New in Tools: Proofreader')).toBe(true)
    expect((await db.select().from(schema.pushRounds)).map((r) => r.resumeAfter)).toEqual([null])

    const third = await runPushRound(db, expo, { now: NOW + 9 * DAY, announcements: [PROOFREADER, SPANISH] })
    expect(third).toMatchObject({ sent: 230, announced: ['language:es'] })
  })

  it('checks at most 2,000 receipts per run, so the sending keeps its budget', async () => {
    await registerPushDevice(db, { token: token(1), locale: 'en', platform: 'android' }, new Date(NOW))
    const deviceId = pushDeviceId(token(1))
    const rows = Array.from({ length: 3000 }, (_, i) => ({ id: `t${i}`, deviceId, sentAt: new Date(NOW - DAY) }))
    for (let i = 0; i < rows.length; i += 33) await db.insert(schema.pushTickets).values(rows.slice(i, i + 33))
    const error = spyOn(console, 'error').mockImplementation(() => {})
    const { expo, asked, sent } = fakeExpo()
    const result = await runPushRound(db, expo, { now: NOW, announcements: [PROOFREADER] })
    error.mockRestore()
    expect(asked.map((a) => a.length)).toEqual([1000, 1000])
    expect(result).toMatchObject({ checkedReceipts: 2000, sent: 1, unfinished: false })
    expect(sent).toHaveLength(1)
    expect(await db.select().from(schema.pushTickets)).toHaveLength(1001)
  })

  it('never sends the same note twice, even when a send fails', async () => {
    await registerPushDevice(db, { token: token(1), locale: 'en', platform: 'android' }, new Date(NOW))
    const error = spyOn(console, 'error').mockImplementation(() => {})
    const failing: ExpoPush = {
      send: () => Promise.reject(new Error('down')),
      receipts: async () => ({}),
    }
    await runPushRound(db, failing, { now: NOW, announcements: [PROOFREADER] })
    // The failed send and the note that reached nobody are both logged.
    expect(error.mock.calls.map((c) => String(c[0]))).toEqual([
      '[push] send failed',
      '[push] round tool:proofreader reached no phone this run',
    ])
    error.mockRestore()
    const { expo, sent } = fakeExpo()
    await runPushRound(db, expo, { now: NOW + 8 * DAY, announcements: [PROOFREADER] })
    expect(sent).toHaveLength(0)
  })
})
