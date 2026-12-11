import { and, count, eq, gt, sql } from 'drizzle-orm'
import { getDb, schema, type Db } from '@/db'
import { preparedFor } from '@/db/prepared'
import type { RequestScope } from '../request'
import { burnVerify, hashPassword, needsRehash, pepperConfigured, safeEqualStrings, validateNewPassword, verifyPassword } from './password'
import {
  clearFailures,
  endOtherSessions,
  endSession,
  loginBlocked,
  readSession,
  recordFailure,
  startSession,
  type AdminSession,
} from './session'

// Server-only: admin sign-in, sessions and account. Called by the admin RPC procedures
// (src/server/rpc/admin.ts), whose auth middleware checks the session for everything but sign-in.

const a = schema.admins
const ph = sql.placeholder

// Built once per database (src/db/prepared.ts). An update's set and a where clause take raw
// values: times there are milliseconds.
const countAdmins = preparedFor((db: Db) => db.select({ n: count() }).from(a).prepare())
const createAdmin = preparedFor((db: Db) =>
  db
    .insert(a)
    .values({ username: ph('username'), passwordHash: ph('passwordHash'), createdAt: ph('now'), passwordChangedAt: ph('now') })
    .onConflictDoNothing({ target: a.username })
    .returning({ id: a.id })
    .prepare(),
)
const adminByUsername = preparedFor((db: Db) =>
  db
    .select()
    .from(a)
    .where(eq(a.username, ph('username')))
    .prepare(),
)
const adminById = preparedFor((db: Db) =>
  db
    .select()
    .from(a)
    .where(eq(a.id, ph('id')))
    .prepare(),
)
const setPasswordHash = preparedFor((db: Db) =>
  db
    .update(a)
    .set({ passwordHash: sql`${ph('passwordHash')}` })
    .where(eq(a.id, ph('id')))
    .prepare(),
)
const setNewPassword = preparedFor((db: Db) =>
  db
    .update(a)
    .set({ passwordHash: sql`${ph('passwordHash')}`, passwordChangedAt: sql`${ph('now')}` })
    .where(eq(a.id, ph('id')))
    .prepare(),
)
const setLastLogin = preparedFor((db: Db) =>
  db
    .update(a)
    .set({ lastLoginAt: sql`${ph('now')}` })
    .where(eq(a.id, ph('id')))
    .prepare(),
)
const liveSessions = preparedFor((db: Db) =>
  db
    .select({ n: count() })
    .from(schema.adminSessions)
    .where(and(eq(schema.adminSessions.adminId, ph('adminId')), gt(schema.adminSessions.expiresAt, ph('now'))))
    .prepare(),
)

const bootstrapCredentials = () => {
  const username = process.env.ADMIN_USERNAME?.trim()
  const password = process.env.ADMIN_PASSWORD
  return username && password ? { username, password } : null
}

async function adminCount(): Promise<number> {
  const row = await countAdmins(await getDb()).get()
  return row?.n ?? 0
}

export type AdminStatus = {
  user: string | null
  /** Why sign-in is unavailable, if it is. */
  unavailable: null | 'no-pepper' | 'no-admin' | 'db-error'
}

export async function getAdminStatus(req: RequestScope): Promise<AdminStatus> {
  if (!pepperConfigured()) return { user: null, unavailable: 'no-pepper' }
  try {
    const session = await readSession(req)
    if (session) return { user: session.username, unavailable: null }
    if (!bootstrapCredentials() && (await adminCount()) === 0) return { user: null, unavailable: 'no-admin' }
    return { user: null, unavailable: null }
  } catch (e) {
    console.error('[admin] status check failed', e)
    return { user: null, unavailable: 'db-error' }
  }
}

/**
 * First-run setup: when no admin exists yet, the ADMIN_USERNAME / ADMIN_PASSWORD env pair is
 * accepted once and becomes the first admin (stored hashed). After that the env pair is ignored.
 */
async function bootstrapFirstAdmin(username: string, password: string): Promise<number | null> {
  const creds = bootstrapCredentials()
  if (!creds) return null
  // Evaluate both comparisons so timing doesn't reveal which one failed.
  const userOk = safeEqualStrings(username, creds.username)
  const passOk = safeEqualStrings(password, creds.password)
  if (!userOk || !passOk) return null
  if ((await adminCount()) > 0) return null

  const created = await createAdmin(await getDb()).get({
    username: creds.username,
    passwordHash: await hashPassword(creds.password),
    now: new Date(),
  })
  if (created) console.info(`[admin] created first admin "${creds.username}" from environment`)
  return created?.id ?? null
}

export async function adminLogin(
  req: RequestScope,
  data: { username: string; password: string },
): Promise<{ ok: true } | { ok: false; error: string }> {
  if (!pepperConfigured()) return { ok: false, error: 'Admin is not configured on this server.' }
  if (await loginBlocked(req)) return { ok: false, error: 'Too many attempts. Try again in 15 minutes.' }

  const db = await getDb()
  const admin = await adminByUsername(db).get({ username: data.username })

  let adminId: number | null = null
  if (admin) {
    if (await verifyPassword(data.password, admin.passwordHash)) {
      adminId = admin.id
      if (needsRehash(admin.passwordHash)) {
        await setPasswordHash(db).run({ passwordHash: await hashPassword(data.password), id: admin.id })
      }
    }
  } else {
    adminId = await bootstrapFirstAdmin(data.username, data.password)
    if (adminId === null) await burnVerify(data.password)
  }

  if (adminId === null) {
    await recordFailure(req)
    return { ok: false, error: 'Wrong username or password.' }
  }

  await clearFailures(req)
  await setLastLogin(db).run({ now: Date.now(), id: adminId })
  await startSession(req, adminId)
  return { ok: true }
}

export async function adminLogout(req: RequestScope): Promise<void> {
  await endSession(req)
}

// ---------------------------------------------------------------------------------------------
// Account
// ---------------------------------------------------------------------------------------------

export type AccountInfo = {
  username: string
  createdAt: string
  passwordChangedAt: string
  lastLoginAt: string | null
  otherSessions: number
  envBootstrapSet: boolean
}

export async function getAccountInfo(session: AdminSession): Promise<AccountInfo> {
  const db = await getDb()
  const admin = await adminById(db).get({ id: session.adminId })
  if (!admin) throw new Error('signed-in admin not found')
  const n = (await liveSessions(db).get({ adminId: admin.id, now: Date.now() }))?.n ?? 0
  return {
    username: admin.username,
    createdAt: admin.createdAt.toISOString(),
    passwordChangedAt: admin.passwordChangedAt.toISOString(),
    lastLoginAt: admin.lastLoginAt?.toISOString() ?? null,
    otherSessions: Math.max(0, n - 1),
    envBootstrapSet: Boolean(process.env.ADMIN_PASSWORD),
  }
}

export async function changePassword(
  req: RequestScope,
  session: AdminSession,
  data: { currentPassword: string; newPassword: string },
): Promise<{ ok: true; signedOut: number } | { ok: false; error: string }> {
  if (await loginBlocked(req)) return { ok: false, error: 'Too many attempts. Try again in 15 minutes.' }

  const db = await getDb()
  const admin = await adminById(db).get({ id: session.adminId })
  if (!admin) throw new Error('signed-in admin not found')
  if (!(await verifyPassword(data.currentPassword, admin.passwordHash))) {
    await recordFailure(req)
    return { ok: false, error: 'Current password is wrong.' }
  }
  const problem = validateNewPassword(data.newPassword, admin.username)
  if (problem) return { ok: false, error: problem }
  if (await verifyPassword(data.newPassword, admin.passwordHash))
    return { ok: false, error: 'Choose a password you are not already using.' }

  await setNewPassword(db).run({ passwordHash: await hashPassword(data.newPassword), now: Date.now(), id: admin.id })
  const signedOut = await endOtherSessions(admin.id, session.sessionId)
  return { ok: true, signedOut }
}

export async function signOutOtherSessions(session: AdminSession): Promise<{ signedOut: number }> {
  return { signedOut: await endOtherSessions(session.adminId, session.sessionId) }
}
