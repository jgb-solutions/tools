import { createTranslator } from '@jgb-solutions/kit/i18n'
import { ANNOUNCEMENTS, type Announcement, dueAnnouncements, type PushNote, pushNote } from '@jgb/core/announcements'
import type { Messages, Translation } from '@jgb/core/i18n'
import { en } from '@jgb/core/messages/en'
import { es } from '@jgb/core/messages/es'
import { fr } from '@jgb/core/messages/fr'
import { negotiateSite, type SiteLocale } from '@jgb/core/site-locales'
import { asc, desc, gt, inArray, lt } from 'drizzle-orm'
import * as z from 'zod'
import type { Db } from '@/db'
import { pushDevices, pushRounds, pushTickets } from '@/db/schema'

/**
 * The daily push cron (the `scheduled` handler in src/server.ts): it checks yesterday's receipts,
 * prunes old phones, then, at most once every PUSH_EVERY_DAYS days, sends one note about whatever
 * shipped (packages/core/src/announcements.ts) to every phone with notes on, in its own language,
 * through Expo's push service. D1 has one writer: the steps run one after another, in pages.
 */

/** The Android channel the app creates (apps/mobile/src/lib/push.ts). */
export const PUSH_CHANNEL = 'news'
/** Expo takes at most 100 messages per request. */
const SEND_CHUNK = 100
/** Expo takes at most 1,000 ids per receipts request. */
const RECEIPT_CHUNK = 1000
/** A ticket's receipt is ready about 15 minutes after the send; check older ones only. */
const RECEIPT_AFTER_MS = 15 * 60_000
/** Phones that haven't opened the app for this long are forgotten. */
const FORGET_AFTER_MS = 180 * 86_400_000
/**
 * Subrequests one run may use: wrangler.jsonc allows 200, and every D1 query and Expo request counts.
 * 20 are left spare. Each step takes from the budget before it runs; when it's spent, the run stops
 * and the round's resume cursor (push_rounds.resume_after) lets the next day's run carry on.
 */
const SUBREQUEST_BUDGET = 180
/** The receipts check may use at most this much of the budget, so the sending always gets the rest. */
const RECEIPTS_BUDGET = 60
/** The most one page of phones can cost: a select, the send, 4 ticket inserts, 1 delete. */
const PAGE_COST = 7
/** Ticket rows per insert: 3 values each, D1's limit is 100 per query. */
const TICKET_ROWS_PER_INSERT = 33

export type ExpoMessage = {
  to: string
  title: string
  body: string
  data: { url: string }
  channelId: string
}
const ErrorDetails = z.object({ error: z.string().optional() }).optional()
const ExpoTicketSchema = z.union([
  z.object({ status: z.literal('ok'), id: z.string() }),
  z.object({ status: z.literal('error'), message: z.string().optional(), details: ErrorDetails }),
])
const ExpoReceiptSchema = z.union([
  z.object({ status: z.literal('ok') }),
  z.object({ status: z.literal('error'), message: z.string().optional(), details: ErrorDetails }),
])
const SendResponse = z.object({ data: z.array(ExpoTicketSchema) })
const ReceiptsResponse = z.object({ data: z.record(z.string(), ExpoReceiptSchema) })
export type ExpoTicket = z.infer<typeof ExpoTicketSchema>
export type ExpoReceipt = z.infer<typeof ExpoReceiptSchema>

/** Expo's push service, injected so tests run without the network. */
export type ExpoPush = {
  send(messages: ExpoMessage[]): Promise<ExpoTicket[]>
  receipts(ids: string[]): Promise<Record<string, ExpoReceipt>>
}

export type PushRoundResult = {
  checkedReceipts: number
  removedDevices: number
  sent: number
  announced: string[]
  /** The round ran out of budget and carries on in the next run. */
  unfinished: boolean
}

/** Counts subrequests: `take` says whether `n` more still fit. */
class Budget {
  spent = 0
  constructor(private left: number) {}
  take(n = 1): boolean {
    if (n > this.left) return false
    this.left -= n
    this.spent += n
    return true
  }
  has(n: number): boolean {
    return n <= this.left
  }
}

const CATALOGS: Record<SiteLocale, Translation> = { en, fr, es }

export async function runPushRound(
  db: Db,
  expo: ExpoPush,
  {
    now = Date.now(),
    announcements = ANNOUNCEMENTS,
    subrequests = SUBREQUEST_BUDGET,
  }: { now?: number; announcements?: readonly Announcement[]; subrequests?: number } = {},
): Promise<PushRoundResult> {
  const result: PushRoundResult = { checkedReceipts: 0, removedDevices: 0, sent: 0, announced: [], unfinished: false }
  const budget = new Budget(subrequests)
  await checkReceipts(db, expo, now, result, budget)

  // Pruning and reading the rounds: 2 subrequests, always within the budget's spare.
  const pruned = await db
    .delete(pushDevices)
    .where(lt(pushDevices.seenAt, new Date(now - FORGET_AFTER_MS)))
    .returning({ id: pushDevices.id })
  result.removedDevices += pruned.length
  const rounds = await db
    .select({ id: pushRounds.announcementId, sentAt: pushRounds.sentAt, resumeAfter: pushRounds.resumeAfter })
    .from(pushRounds)
  budget.take(2)

  // An unfinished round goes first, from where it stopped; nothing new goes out until it's done.
  const resuming = rounds.filter((r) => r.resumeAfter !== null)
  let due: Announcement[]
  let after = ''
  if (resuming.length > 0) {
    const ids = new Set(resuming.map((r) => r.id))
    due = announcements.filter((a) => ids.has(a.id))
    after = resuming[0]!.resumeAfter!
    if (due.length === 0) {
      // Its announcements were taken out of the list: close the round.
      await db
        .update(pushRounds)
        .set({ resumeAfter: null })
        .where(inArray(pushRounds.announcementId, [...ids]))
      return result
    }
  } else {
    const lastSentAt = rounds.reduce<number | null>((max, r) => Math.max(max ?? 0, r.sentAt.getTime()), null)
    due = dueAnnouncements(announcements, new Set(rounds.map((r) => r.id)), lastSentAt, now)
    if (due.length === 0) return result
    // Marked sent first: a failure halfway never sends the same note twice.
    budget.take()
    await db
      .insert(pushRounds)
      .values(due.map((a) => ({ announcementId: a.id, sentAt: new Date(now) })))
      .onConflictDoNothing()
  }
  result.announced = due.map((a) => a.id)

  const notes = new Map<SiteLocale, PushNote>()
  const noteFor = (locale: string) => {
    // A device registered as Creole (or anything else) reads French, then English, like the site.
    const l = negotiateSite(locale)
    let note = notes.get(l)
    if (!note) {
      note = pushNote(due, createTranslator<Messages>(l, CATALOGS[l], en))
      notes.set(l, note)
    }
    return note
  }

  let finished = false
  // One subrequest is kept for saving the cursor (or clearing it at the end).
  while (budget.has(PAGE_COST + 1)) {
    budget.take()
    const devices = await db
      .select({ id: pushDevices.id, token: pushDevices.token, locale: pushDevices.locale })
      .from(pushDevices)
      .where(gt(pushDevices.id, after))
      .orderBy(asc(pushDevices.id))
      .limit(SEND_CHUNK)
    if (devices.length === 0) {
      finished = true
      break
    }
    after = devices[devices.length - 1]!.id

    const messages = devices.map((d) => {
      const note = noteFor(d.locale)
      return { to: d.token, title: note.title, body: note.body, data: { url: note.url }, channelId: PUSH_CHANNEL }
    })
    let tickets: ExpoTicket[]
    budget.take()
    try {
      tickets = await expo.send(messages)
    } catch (e) {
      console.error('[push] send failed', e)
      if (devices.length < SEND_CHUNK) {
        finished = true
        break
      }
      continue
    }
    const waiting: { id: string; deviceId: string; sentAt: Date }[] = []
    const gone: string[] = []
    tickets.forEach((ticket, i) => {
      const device = devices[i]
      if (!device) return
      if (ticket.status === 'ok') waiting.push({ id: ticket.id, deviceId: device.id, sentAt: new Date(now) })
      else if (ticket.details?.error === 'DeviceNotRegistered') gone.push(device.id)
    })
    result.sent += waiting.length
    for (let i = 0; i < waiting.length; i += TICKET_ROWS_PER_INSERT) {
      budget.take()
      await db
        .insert(pushTickets)
        .values(waiting.slice(i, i + TICKET_ROWS_PER_INSERT))
        .onConflictDoNothing()
    }
    if (gone.length > 0) budget.take()
    result.removedDevices += await removeDevices(db, gone)
    if (devices.length < SEND_CHUNK) {
      finished = true
      break
    }
  }

  const ids = result.announced
  if (finished) {
    if (resuming.length > 0) await db.update(pushRounds).set({ resumeAfter: null }).where(inArray(pushRounds.announcementId, ids))
  } else {
    result.unfinished = true
    await db.update(pushRounds).set({ resumeAfter: after }).where(inArray(pushRounds.announcementId, ids))
    console.error(`[push] round ${ids.join(', ')} ran out of subrequests after phone ${after}; the next run carries on`)
  }
  // Every page failed (Expo down, or every token gone): the note reached nobody this run.
  if (result.sent === 0) console.error(`[push] round ${ids.join(', ')} reached no phone this run`, result)
  return result
}

/**
 * Receipts of tickets sent at least 15 minutes ago: phones Expo can't reach any more are forgotten.
 * Each page costs a select, the Expo request and up to 10 deletes of each kind (22); it stops when
 * its budget can't pay for another page, and the rest waits for the next run.
 *
 * Tickets with no receipt are deleted too: Expo keeps receipts for about a day, so with this cron
 * running once a day a missing receipt means it expired. If the cron ever runs more often, keep
 * tickets with no receipt until they're a day old, or they're dropped before Expo has answered.
 */
async function checkReceipts(db: Db, expo: ExpoPush, now: number, result: PushRoundResult, budget: Budget) {
  const pageCost = 2 + 2 * Math.ceil(RECEIPT_CHUNK / 100)
  // Gate on the worst case, then count what each page really used.
  while (budget.spent + pageCost <= RECEIPTS_BUDGET && budget.take()) {
    const tickets = await db
      .select({ id: pushTickets.id, deviceId: pushTickets.deviceId })
      .from(pushTickets)
      .where(lt(pushTickets.sentAt, new Date(now - RECEIPT_AFTER_MS)))
      .orderBy(desc(pushTickets.sentAt))
      .limit(RECEIPT_CHUNK)
    if (tickets.length === 0) return
    budget.take(1 + 2 * Math.ceil(tickets.length / 100))
    let receipts: Record<string, ExpoReceipt>
    try {
      receipts = await expo.receipts(tickets.map((t) => t.id))
    } catch (e) {
      console.error('[push] receipts failed', e)
      return
    }
    const gone = tickets.filter((t) => {
      const r = receipts[t.id]
      return r?.status === 'error' && r.details?.error === 'DeviceNotRegistered'
    })
    result.removedDevices += await removeDevices(db, [...new Set(gone.map((t) => t.deviceId))])
    result.checkedReceipts += tickets.length
    // Checked (or expired at Expo after a day): done with them.
    const ids = tickets.map((t) => t.id)
    for (let i = 0; i < ids.length; i += 100) {
      await db.delete(pushTickets).where(inArray(pushTickets.id, ids.slice(i, i + 100)))
    }
    if (tickets.length < RECEIPT_CHUNK) return
  }
  console.error('[push] receipts check stopped at its budget; the rest waits for the next run')
}

async function removeDevices(db: Db, ids: string[]): Promise<number> {
  let removed = 0
  for (let i = 0; i < ids.length; i += 100) {
    const rows = await db
      .delete(pushDevices)
      .where(inArray(pushDevices.id, ids.slice(i, i + 100)))
      .returning({ id: pushDevices.id })
    removed += rows.length
  }
  return removed
}

const EXPO_API = 'https://exp.host/--/api/v2/push'

/** Expo's push service over HTTP. `accessToken` is the optional EXPO_ACCESS_TOKEN secret. */
export function expoPush(accessToken?: string): ExpoPush {
  const headers: Record<string, string> = { 'content-type': 'application/json', accept: 'application/json' }
  if (accessToken) headers.authorization = `Bearer ${accessToken}`
  const post = async (path: string, body: unknown): Promise<unknown> => {
    const res = await fetch(`${EXPO_API}/${path}`, { method: 'POST', headers, body: JSON.stringify(body) })
    if (!res.ok) throw new Error(`Expo ${path}: HTTP ${res.status}`)
    return res.json()
  }
  return {
    send: async (messages) => SendResponse.parse(await post('send', messages)).data,
    receipts: async (ids) => ReceiptsResponse.parse(await post('getReceipts', { ids })).data,
  }
}
