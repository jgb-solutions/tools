import { assertPublicHost, BlockedHostError, isTestAllowedHost } from './url-safety'

// Server-only. Outbound requests to user-supplied URLs go through here so every redirect hop is
// checked against private address ranges (SSRF protection).

export class TooManyRedirectsError extends Error {
  constructor() {
    super('Too many redirects.')
    this.name = 'TooManyRedirectsError'
  }
}

type SafeFetchOptions = {
  userAgent: string
  timeoutMs: number
  maxRedirects?: number
  accept?: string
  /** Called once the first host passed the safety check and a request is about to be made. */
  onRequest?: () => void
  /** Makes each request (default: the global fetch). The site passes one that answers its own address itself. */
  fetcher?: Fetcher
  /** Only these hosts may be requested, the first and every redirect hop (BlockedHostError otherwise). */
  allowHost?: (hostname: string) => boolean
}

/** How a request is made; see `SafeFetchOptions.fetcher`. */
export type Fetcher = (request: Request) => Promise<Response>

/**
 * GET `url`, following redirects manually (each hop's host must be public). Resolves with the final
 * non-redirect response — its body is left unread for the caller — and the URL it came from.
 * Throws BlockedHostError, TooManyRedirectsError or the underlying fetch error.
 */
export async function safeFetch(url: URL, opts: SafeFetchOptions): Promise<{ response: Response; url: URL }> {
  const signal = AbortSignal.timeout(opts.timeoutMs)
  let current = url
  for (let hop = 0; hop <= (opts.maxRedirects ?? 5); hop++) {
    if (current.protocol !== 'https:' && opts.allowHost) throw new BlockedHostError()
    if (opts.allowHost && !opts.allowHost(current.hostname)) throw new BlockedHostError()
    if (!isTestAllowedHost(current.hostname)) await assertPublicHost(current.hostname)
    if (hop === 0) opts.onRequest?.()
    const request = new Request(current, {
      method: 'GET',
      redirect: 'manual',
      signal,
      headers: { 'user-agent': opts.userAgent, ...(opts.accept ? { accept: opts.accept } : {}) },
    })
    const response = await (opts.fetcher ?? fetch)(request)
    const location = response.headers.get('location')
    if (response.status >= 300 && response.status < 400 && location) {
      await response.body?.cancel()
      const next = new URL(location, current)
      // A redirect to a non-web scheme ends the chain; report the redirect itself.
      if (next.protocol !== 'http:' && next.protocol !== 'https:') return { response, url: current }
      current = next
      continue
    }
    return { response, url: current }
  }
  throw new TooManyRedirectsError()
}

/** Read at most `maxBytes` of a response body as text (the rest is discarded). */
export async function readTextCapped(response: Response, maxBytes: number): Promise<string> {
  const reader = response.body?.getReader()
  if (!reader) return ''
  const chunks: Uint8Array[] = []
  let size = 0
  while (size < maxBytes) {
    const { done, value } = await reader.read()
    if (done) break
    chunks.push(value)
    size += value.byteLength
  }
  await reader.cancel().catch(() => {})
  const all = new Uint8Array(Math.min(size, maxBytes))
  let offset = 0
  for (const c of chunks) {
    const part = c.subarray(0, all.length - offset)
    all.set(part, offset)
    offset += part.byteLength
    if (offset >= all.length) break
  }
  return new TextDecoder('utf-8', { fatal: false }).decode(all)
}
