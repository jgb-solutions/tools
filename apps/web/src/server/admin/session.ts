import { deleteCookie, getCookie, setCookie } from '@orpc/server/helpers'
import { and, count, eq, gt, lt, ne, sql } from 'drizzle-orm'
import { getDb, schema, type Db } from '@/db'
import { preparedFor } from '@/db/prepared'
import type { RequestScope } from '../request'
import { hashIp, newSessionToken, pepperConfigured, sha256 } from './password'

/**
 * Admin sessions live in `admin_sessions`. The cookie holds a random token; the table holds only
 * its SHA-256, so a DB leak can't be replayed as a login. Sign-out deletes the row.
 */
const COOKIE = 'jgb_admin'
const SESSION_HOURS = 12

export type AdminSession = { adminId: number; username: string; sessionId: string }

const s = schema.adminSessions
const f = schema.adminLoginFailures
const ph = sql.placeholder

// Built once per database (src/db/prepared.ts). Times in a where clause are milliseconds.
const insertSession = preparedFor((db: Db) =>
  db
    .insert(s)
    .values({ id: ph('id'), adminId: ph('adminId'), userAgent: ph('userAgent'), createdAt: ph('now'), expiresAt: ph('expiresAt') })
    .prepare(),
)
const deleteExpiredSessions = preparedFor((db: Db) =>
  db
    .delete(s)
    .where(lt(s.expiresAt, ph('now')))
    .prepare(),
)
const sessionById = preparedFor((db: Db) =>
  db
    .select({ adminId: schema.admins.id, username: schema.admins.username, sessionId: s.id })
    .from(s)
    .innerJoin(schema.admins, eq(schema.admins.id, s.adminId))
    .where(and(eq(s.id, ph('id')), gt(s.expiresAt, ph('now'))))
    .prepare(),
)
const deleteSession = preparedFor((db: Db) =>
  db
    .delete(s)
    .where(eq(s.id, ph('id')))
    .prepare(),
)
const deleteOtherSessions = preparedFor((db: Db) =>
  db
    .delete(s)
    .where(and(eq(s.adminId, ph('adminId')), ne(s.id, ph('keepId'))))
    .returning({ id: s.id })
    .prepare(),
)
const failuresSince = preparedFor((db: Db) =>
  db
    .select({ n: count() })
    .from(f)
    .where(and(eq(f.ipHash, ph('ipHash')), gt(f.createdAt, ph('since'))))
    .prepare(),
)
const insertFailure = preparedFor((db: Db) =>
  db
    .insert(f)
    .values({ ipHash: ph('ipHash'), createdAt: ph('now') })
    .prepare(),
)
const deleteOldFailures = preparedFor((db: Db) =>
  db
    .delete(f)
    .where(lt(f.createdAt, ph('before')))
    .prepare(),
)
const clearFailuresFor = preparedFor((db: Db) =>
  db
    .delete(f)
    .where(eq(f.ipHash, ph('ipHash')))
    .prepare(),
)

export async function startSession(req: RequestScope, adminId: number) {
  const token = newSessionToken()
  const db = await getDb()
  const now = new Date()
  await insertSession(db).run({
    id: sha256(token),
    adminId,
    userAgent: req.headers.get('user-agent')?.slice(0, 300) ?? null,
    now,
    expiresAt: new Date(now.getTime() + SESSION_HOURS * 3600_000),
  })
  // Housekeeping: drop expired sessions.
  await deleteExpiredSessions(db).run({ now: now.getTime() })

  setCookie(req.resHeaders, COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'strict',
    path: '/',
    maxAge: SESSION_HOURS * 3600,
  })
}

/** The signed-in admin, or null. Checks the token against the DB and its expiry every time. */
export async function readSession(req: RequestScope): Promise<AdminSession | null> {
  if (!pepperConfigured()) return null
  const token = getCookie(req.headers, COOKIE)
  if (!token || token.length > 100) return null
  const row = await sessionById(await getDb()).get({ id: sha256(token), now: Date.now() })
  return row ?? null
}

export async function endSession(req: RequestScope) {
  const token = getCookie(req.headers, COOKIE)
  if (token) {
    await deleteSession(await getDb()).run({ id: sha256(token) })
  }
  deleteCookie(req.resHeaders, COOKIE, { path: '/' })
}

/** Delete every session for this admin except `keepSessionId`. Returns how many were removed. */
export async function endOtherSessions(adminId: number, keepSessionId: string): Promise<number> {
  const removed = await deleteOtherSessions(await getDb()).all({ adminId, keepId: keepSessionId })
  return removed.length
}

// ---------------------------------------------------------------------------------------------
// Brute-force brake, shared across all server instances via the DB.
// ---------------------------------------------------------------------------------------------

const MAX_FAILURES = 5
const WINDOW_MINUTES = 15

const ipKey = (req: RequestScope) => hashIp(req.ip ?? 'unknown')

export async function loginBlocked(req: RequestScope): Promise<boolean> {
  const row = await failuresSince(await getDb()).get({ ipHash: ipKey(req), since: Date.now() - WINDOW_MINUTES * 60_000 })
  return (row?.n ?? 0) >= MAX_FAILURES
}

export async function recordFailure(req: RequestScope) {
  const db = await getDb()
  const now = new Date()
  await insertFailure(db).run({ ipHash: ipKey(req), now })
  await deleteOldFailures(db).run({ before: now.getTime() - 86_400_000 })
}

export async function clearFailures(req: RequestScope) {
  await clearFailuresFor(await getDb()).run({ ipHash: ipKey(req) })
}
