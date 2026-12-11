import type { Fetcher } from '@jgb/core/outbound/safe-fetch'
import { SITE } from '@/site'
import type { RequestScope } from './request'

/**
 * Is It Down and Link Preview fetch the address a visitor types. When that address is this site
 * itself, a Worker can't fetch it: Cloudflare answers a Worker's fetch of its own Custom Domain
 * with a 522 (a text/plain error page), and a workers.dev preview's fetch of itself with a 1042.
 * So our own pages and files are read from the build's static files (the ASSETS binding) instead.
 * Every public page is prerendered, so that is the page a visitor would get.
 */
export function ownSiteFetcher(req: RequestScope): Fetcher {
  // Host and port, so a local test server on another port is still fetched normally.
  const own = new Set([new URL(SITE.url).host])
  const host = req.headers.get('host')
  if (host) own.add(host.toLowerCase())
  return async (request) => {
    if (!own.has(new URL(request.url).host)) return fetch(request)
    // Loaded on first use, so unit tests (which never reach this) don't need the Workers runtime.
    const { env } = await import('cloudflare:workers')
    return env.ASSETS.fetch(request)
  }
}
