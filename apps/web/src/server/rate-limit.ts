import type { RateLimiter, RateLimitOptions, RateLimitResult } from '@orpc/ratelimit'
import { createHmac, randomBytes } from 'node:crypto'
import { getDb } from '@/db'
import { consume, type RateRule } from './rate-limit-core'

/**
 * oRPC rate limiter (@orpc/ratelimit's RateLimiter interface) backed by our `rate_limits` table
 * in D1, so every server instance shares the counts. The `ratelimit()` middleware in
 * src/server/rpc/router.ts calls it per procedure; RateLimitHandlerPlugin adds the RateLimit-* and
 * Retry-After headers. Fails open: if the database is unavailable the request is allowed (and
 * logged) rather than breaking the tool.
 */
class DatabaseRateLimiter implements RateLimiter {
  constructor(private readonly rules: readonly RateRule[]) {}

  async limit(key: string, options?: RateLimitOptions): Promise<RateLimitResult> {
    try {
      return await consume(await getDb(), key, this.rules, Date.now(), options?.weight ?? 1)
    } catch (e) {
      console.error('[rate-limit] check failed, allowing request', e)
      return { success: true }
    }
  }
}

/** Limits per client IP. Tuned for humans using the tools; scripts hit them quickly. */
export const limiters = {
  /** Is It Down checks: each one makes an outbound request, so this is the abuse-sensitive one. */
  check: new DatabaseRateLimiter([
    { limit: 20, windowSec: 60 },
    { limit: 200, windowSec: 86_400 },
  ]),
  /** Anonymous usage events. */
  usage: new DatabaseRateLimiter([{ limit: 60, windowSec: 60 }]),
  /** Thumbnail lookups saved to this browser's Recent list (any site; the key keeps its old name). */
  youtube: new DatabaseRateLimiter([{ limit: 30, windowSec: 60 }]),
  /** Thumbnail lookups: each one calls the video site's API (results are cached). */
  thumbnail: new DatabaseRateLimiter([
    { limit: 30, windowSec: 60 },
    { limit: 300, windowSec: 86_400 },
  ]),
  /** Thumbnail downloads through our server (one image each, from the sites' image hosts only). */
  thumbnailImage: new DatabaseRateLimiter([
    { limit: 30, windowSec: 60 },
    { limit: 300, windowSec: 86_400 },
  ]),
  /** Error reports from browsers and the app (each call carries up to 10). */
  errors: new DatabaseRateLimiter([{ limit: 30, windowSec: 60 }]),
  /** The app turning push notes on or off (once per launch at most, more when switching). */
  push: new DatabaseRateLimiter([
    { limit: 10, windowSec: 60 },
    { limit: 100, windowSec: 86_400 },
  ]),
  /** Link Preview checks: fetch a page and its share image. */
  preview: new DatabaseRateLimiter([
    { limit: 20, windowSec: 60 },
    { limit: 300, windowSec: 86_400 },
  ]),
}

// A per-instance fallback keeps IP hashes unlinkable even if no secret is configured (limits then
// hold per Worker instance, which is acceptable for dev). Made on first use: Workers can't generate
// random values while a module loads.
let fallbackSecret: string | undefined
const ipSecret = () =>
  process.env.IP_HASH_SECRET || process.env.ADMIN_PASSWORD_PEPPER || (fallbackSecret ??= randomBytes(32).toString('hex'))

/** The rate-limit key for a bucket and client IP: the IP is stored only as a keyed, one-way hash. */
export function rateLimitKey(bucket: keyof typeof limiters, ip: string | null): string {
  return `${bucket}:${createHmac('sha256', ipSecret())
    .update(ip ?? 'unknown')
    .digest('hex')
    .slice(0, 32)}`
}
