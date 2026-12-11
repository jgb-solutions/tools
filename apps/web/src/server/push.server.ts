import { createHash } from 'node:crypto'
import type { PushRegister } from '@jgb/core/api'
import { eq } from 'drizzle-orm'
import type { Db } from '@/db'
import { pushDevices } from '@/db/schema'

/** The row id for a token: its SHA-256, so each phone has one row however often it registers. */
export const pushDeviceId = (token: string) => createHash('sha256').update(token).digest('hex')

/**
 * Turn the app's push notes on for one phone, or refresh its language and `seen_at` (the app
 * re-registers on launch, at most once a day, and when its language changes). The router validates
 * the token's format and rate-limits the call first.
 */
export async function registerPushDevice(db: Db, input: PushRegister, now = new Date()): Promise<void> {
  await db
    .insert(pushDevices)
    .values({
      id: pushDeviceId(input.token),
      token: input.token,
      locale: input.locale,
      platform: input.platform,
      createdAt: now,
      seenAt: now,
    })
    .onConflictDoUpdate({
      target: pushDevices.id,
      set: { token: input.token, locale: input.locale, platform: input.platform, seenAt: now },
    })
}

/** Turn them off: forget the phone's token (its waiting tickets go with it). */
export async function unregisterPushDevice(db: Db, token: string): Promise<void> {
  await db.delete(pushDevices).where(eq(pushDevices.id, pushDeviceId(token)))
}
