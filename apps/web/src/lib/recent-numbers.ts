import type { CountryCode } from 'libphonenumber-js'
import { readLocal, writeLocal } from './local-store'
import type { MessengerId } from '@jgb/core/messenger-links'

/** A number the user recently opened a chat with. Stored only in this browser's localStorage. */
export type RecentNumber = { e164: string; country: CountryCode; platform: MessengerId; at: number }

const KEY = 'textAnyone.recent'
const LIMIT = 6

export function loadRecent(): RecentNumber[] {
  const list = readLocal<unknown>(KEY, [])
  return Array.isArray(list) ? (list as RecentNumber[]).slice(0, LIMIT) : []
}

const save = (list: RecentNumber[]) => writeLocal(KEY, list)

/** Move (or add) the number to the front and return the new list. */
export function rememberNumber(entry: Omit<RecentNumber, 'at'>): RecentNumber[] {
  const next = [{ ...entry, at: Date.now() }, ...loadRecent().filter((r) => r.e164 !== entry.e164)].slice(0, LIMIT)
  save(next)
  return next
}

export function forgetNumber(e164: string): RecentNumber[] {
  const next = loadRecent().filter((r) => r.e164 !== e164)
  save(next)
  return next
}

export function clearRecent(): RecentNumber[] {
  save([])
  return []
}
