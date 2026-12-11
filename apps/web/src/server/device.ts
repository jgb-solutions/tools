import { getCookie, setCookie } from '@orpc/server/helpers'
import { sql } from 'drizzle-orm'
import { getDb, schema, type Db } from '@/db'
import { excluded, preparedFor } from '@/db/prepared'
import type { RequestScope } from './request'

const COOKIE = 'jgb_device'
const ONE_YEAR = 60 * 60 * 24 * 365
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

const d = schema.devices
// Built once per database (src/db/prepared.ts); the times are passed in, as defaults would be frozen.
const touchDevice = preparedFor((db: Db) =>
  db
    .insert(d)
    .values({ id: sql.placeholder('id'), createdAt: sql.placeholder('now'), lastSeenAt: sql.placeholder('now') })
    .onConflictDoUpdate({ target: d.id, set: { lastSeenAt: excluded(d.lastSeenAt) } })
    .prepare(),
)

/** The anonymous device id from the cookie, if this browser has one. Never creates one. */
export function readDeviceId(req: RequestScope): string | undefined {
  const id = getCookie(req.headers, COOKIE)
  return id && UUID_RE.test(id) ? id : undefined
}

/**
 * The device id, creating the cookie + row on first use. Only call this when a tool actually needs
 * to remember something — visitors who never save anything never get a cookie.
 */
export async function ensureDeviceId(req: RequestScope): Promise<string> {
  const id = readDeviceId(req) ?? crypto.randomUUID()
  setCookie(req.resHeaders, COOKIE, id, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
    maxAge: ONE_YEAR,
  })
  await touchDevice(await getDb()).run({ id, now: new Date() })
  return id
}
