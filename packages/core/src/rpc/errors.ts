import { ORPCError } from '@orpc/client'

/**
 * When `error` is a rate limit (TOO_MANY_REQUESTS from the ratelimit middleware), the seconds to
 * wait before trying again; otherwise null. Works for in-process and HTTP calls (one ORPCError class).
 */
export function rateLimitedFor(error: unknown, now = Date.now()): number | null {
  if (!(error instanceof ORPCError) || error.code !== 'TOO_MANY_REQUESTS') return null
  const reset: unknown = Reflect.get(Object(error.data), 'reset')
  return retryAfterSec(typeof reset === 'number' ? reset : undefined, now)
}

/** Seconds until a TOO_MANY_REQUESTS limit lifts (from the error's `reset`), at least 1. */
export function retryAfterSec(reset: number | undefined, now = Date.now()): number {
  return reset ? Math.max(1, Math.ceil((reset - now) / 1000)) : 60
}

/** "45 seconds" / "3 minutes": how long to wait, for messages. */
export function waitText(seconds: number): string {
  return seconds < 90 ? `${seconds} seconds` : `${Math.ceil(seconds / 60)} minutes`
}
