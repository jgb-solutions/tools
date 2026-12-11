import * as z from 'zod'
import { CheckResultSchema } from '../api'
import { describeFetchError } from './fetch-errors'
import { safeFetch, TooManyRedirectsError, type Fetcher } from './safe-fetch'
import { SITE_URL } from './site-url'
import { BlockedHostError, normalizeUrl } from './url-safety'

/**
 * Is It Down's check of one address: the only part that reaches the outside site, with the
 * private-address, redirect and time limits. Storage, stats and history stay in the site
 * (apps/web/src/server/check-site.server.ts).
 */

const TIMEOUT_MS = 10_000

export const SiteProbeSchema = z.object({
  result: CheckResultSchema,
  /** Input was a valid public URL: worth keeping in the device's history. */
  valid: z.boolean(),
  /** DNS resolved and we attempted a request: worth counting in global domain stats. */
  reached: z.boolean(),
})
export type SiteProbe = z.infer<typeof SiteProbeSchema>

export async function probeSite(input: string, { fetcher }: { fetcher?: Fetcher } = {}): Promise<SiteProbe> {
  const start = performance.now()
  const elapsed = () => Math.round(performance.now() - start)

  let current: URL
  try {
    current = normalizeUrl(input)
  } catch (e) {
    return { result: { status: 'unreachable', url: input, error: (e as Error).message, responseMs: 0 }, valid: false, reached: false }
  }
  const requested = current.toString()
  let reached = false

  try {
    const { response, url } = await safeFetch(current, {
      userAgent: `JGBTools-IsItDown/1.0 (+${SITE_URL}/is-it-down)`,
      timeoutMs: TIMEOUT_MS,
      onRequest: () => (reached = true),
      fetcher,
    })
    await response.body?.cancel()
    // 5xx means the server is up but broken; treat it as down. 4xx still means it answered.
    return {
      result: {
        status: response.status >= 500 ? 'down' : 'up',
        url: requested,
        finalUrl: url.toString(),
        httpStatus: response.status,
        responseMs: elapsed(),
      },
      valid: true,
      reached,
    }
  } catch (e) {
    // Our own safety errors keep their message; network failures get a runtime-independent one.
    const ours = e instanceof BlockedHostError || e instanceof TooManyRedirectsError
    const message = ours ? e.message : describeFetchError(e, TIMEOUT_MS)
    const blocked = e instanceof BlockedHostError && !reached
    return { result: { status: 'unreachable', url: requested, error: message, responseMs: elapsed() }, valid: !blocked, reached }
  }
}
