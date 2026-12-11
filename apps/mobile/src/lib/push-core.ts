import * as z from 'zod'

/**
 * The push notes' rules, as plain functions (tested with `bun test`); the native side is ./push.ts.
 *
 * A short note when a new tool or language ships, at most once a week. Asked
 * once, never at launch: when the second tool is opened. Settings has the switch.
 */

/** Where the choice and the last registration are kept (AsyncStorage). */
export const PUSH_KEY = 'push'

export const PushStateSchema = z.object({
  /** null: never asked yet. */
  choice: z.enum(['on', 'off']).nullable(),
  /** The offer was shown (once per install, whatever the answer). */
  offered: z.boolean(),
  /** What the server last accepted, so the app re-registers only when something changed. */
  token: z.string().nullable(),
  locale: z.string().nullable(),
  syncedAt: z.number().nullable(),
})
export type PushState = z.infer<typeof PushStateSchema>

export const INITIAL_PUSH_STATE: PushState = { choice: null, offered: false, token: null, locale: null, syncedAt: null }

/** A stored state, or the initial one when it's missing or damaged. */
export function parsePushState(raw: string | null): PushState {
  if (!raw) return INITIAL_PUSH_STATE
  try {
    const parsed = PushStateSchema.safeParse(JSON.parse(raw))
    return parsed.success ? parsed.data : INITIAL_PUSH_STATE
  } catch {
    return INITIAL_PUSH_STATE
  }
}

/** Re-register at most once a day (it keeps `seen_at` fresh, so the server keeps the phone). */
export const RESYNC_MS = 86_400_000

/** Whether to send the token to the server again: it or the language changed, or a day passed. */
export function needsRegister(state: PushState, token: string, locale: string, now: number): boolean {
  if (state.choice !== 'on') return false
  return state.token !== token || state.locale !== locale || state.syncedAt === null || now - state.syncedAt >= RESYNC_MS
}

/** The tool open that brings the offer: the second in a session. */
export const OFFER_ON_OPEN = 2

export function shouldOffer(state: PushState, opensThisSession: number): boolean {
  return state.choice === null && !state.offered && opensThisSession === OFFER_ON_OPEN
}

/** App screens a note may open; anything else opens the home screen. */
export function noteRoute(url: unknown, knownRoutes: readonly string[]): string {
  return typeof url === 'string' && knownRoutes.includes(url) ? url : '/'
}
