import type { ThumbnailResult } from '@jgb/core/api'
import { ThumbnailResultSchema } from '@jgb/core/api'
import { fetchThumbnailImage, lookupThumbnail, ThumbnailImageError, type ThumbnailCache } from '@jgb/core/outbound/thumbnail'
import { thumbnailSiteForImageHost } from '@jgb/core/thumbnail-sites'
import { ORPCError } from '@orpc/server'
import { recordUsage } from './record-usage'
import type { RequestScope } from './request'

/**
 * Thumbnail tool, server side: looks a link up on its site's API (packages/core/src/outbound/thumbnail.ts)
 * and downloads one thumbnail through us, from the supported sites' image hosts only. Called by the
 * RPC router (src/server/rpc/router.ts), which also applies the rate limits. Nothing about the
 * visitor or the link is stored: only a per-site count, and lookups kept a while in Cloudflare's
 * cache (by site and video id) so repeated lookups don't call the site again.
 */

// The tool's id stays 'youtube' (the released app and the usage history use it).
const TOOL = 'youtube'
const CACHE_ORIGIN = 'https://thumbnail-cache.internal/'

type EdgeCache = {
  match(request: Request): Promise<Response | undefined>
  put(request: Request, response: Response): Promise<void>
}

/** Cloudflare's cache for this data center (absent in unit tests and outside Workers). */
function edgeCache(): ThumbnailCache | undefined {
  const cache = (globalThis as { caches?: { default?: EdgeCache } }).caches?.default
  if (!cache) return undefined
  const key = (k: string) => new Request(CACHE_ORIGIN + encodeURIComponent(k))
  return {
    async get(k) {
      const hit = await cache.match(key(k))
      if (!hit) return null
      const parsed = ThumbnailResultSchema.safeParse(await hit.json().catch(() => null))
      return parsed.success ? parsed.data : null
    },
    async put(k, value, ttlSec) {
      await cache.put(
        key(k),
        new Response(JSON.stringify(value), {
          headers: { 'content-type': 'application/json', 'cache-control': `public, max-age=${ttlSec}` },
        }),
      )
    },
  }
}

export async function runThumbnailLookup(req: RequestScope, url: string): Promise<ThumbnailResult> {
  const result = await lookupThumbnail(url, { cache: edgeCache() })
  await recordUsage(req.headers, TOOL, 'site', result.status === 'unsupported' ? 'unsupported' : result.site)
  return result
}

/** One thumbnail, as a file named for saving. */
export async function downloadThumbnail(req: RequestScope, input: { url: string; name: string }): Promise<File> {
  try {
    const { bytes, type, ext } = await fetchThumbnailImage(input.url)
    const site = thumbnailSiteForImageHost(new URL(input.url).hostname)
    if (site) await recordUsage(req.headers, TOOL, 'proxy_download', site)
    const base =
      input.name
        .replace(/\.[a-z0-9]{2,4}$/i, '')
        .replace(/[^A-Za-z0-9_-]/g, '-')
        .replace(/-+/g, '-')
        .slice(0, 80) || 'thumbnail'
    return new File([bytes], `${base}.${ext}`, { type })
  } catch (e) {
    if (e instanceof ThumbnailImageError)
      throw new ORPCError(e.reason === 'not_allowed' ? 'BAD_REQUEST' : e.reason === 'unavailable' ? 'NOT_FOUND' : 'UNPROCESSABLE_CONTENT', {
        message: e.message,
      })
    throw e
  }
}
