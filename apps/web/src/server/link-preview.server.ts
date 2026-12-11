import { RecentLinkSchema, type LinkPreviewResult, type RecentLink } from '@jgb/core/api'
import * as z from 'zod'
import { ensureDeviceId, readDeviceId } from './device'
import { recordUsage } from './record-usage'
import type { RequestScope } from './request'
import { readToolState, writeToolState } from './tool-state'
import { inspectLink } from '@jgb/core/outbound/link-preview'
import { ownSiteFetcher } from './own-site-fetch'

// Server-only: Link Preview's page/image fetching and this browser's recent list. Called by the RPC
// router (src/server/rpc/router.ts), which also applies the rate limit.

const TOOL = 'link-preview'
const KEY = 'recent'
const MAX_RECENT = 10

/** Stored lists are re-validated on the way out: anything malformed is dropped. */
function sanitize(list: unknown): RecentLink[] {
  const parsed = z.array(z.unknown()).safeParse(list)
  if (!parsed.success) return []
  return parsed.data
    .flatMap((item) => {
      const entry = RecentLinkSchema.safeParse(item)
      return entry.success ? [entry.data] : []
    })
    .slice(0, MAX_RECENT)
}

export async function recentLinks(req: RequestScope): Promise<RecentLink[]> {
  const deviceId = readDeviceId(req)
  return deviceId ? sanitize(await readToolState(deviceId, TOOL, KEY)) : []
}

export async function clearRecentLinks(req: RequestScope): Promise<void> {
  const deviceId = readDeviceId(req)
  if (!deviceId) return
  await writeToolState(deviceId, TOOL, KEY, [])
  await recordUsage(req.headers, 'link-preview', 'clear_history')
}

async function rememberLink(req: RequestScope, result: Extract<LinkPreviewResult, { status: 'ok' }>): Promise<RecentLink[]> {
  const deviceId = await ensureDeviceId(req)
  const current = sanitize(await readToolState(deviceId, TOOL, KEY))
  const entry: RecentLink = {
    url: result.url,
    title: (result.meta.og.title ?? result.meta.title)?.slice(0, 200) ?? null,
    verdict: result.verdict,
    at: new Date().toISOString(),
  }
  const next = [entry, ...current.filter((r) => r.url !== entry.url)].slice(0, MAX_RECENT)
  await writeToolState(deviceId, TOOL, KEY, next)
  return next
}

/**
 * Inspect and count one Link Preview check. With `remember` (the website), a successful check is
 * added to this browser's recent list and the updated list is returned; otherwise `recent` is null.
 */
export async function runLinkPreview(
  req: RequestScope,
  url: string,
  { remember }: { remember: boolean },
): Promise<{ result: LinkPreviewResult; recent: RecentLink[] | null }> {
  const result = await inspectLink(url, { fetcher: ownSiteFetcher(req) })
  await recordUsage(req.headers, 'link-preview', 'check', result.status === 'ok' ? result.verdict : 'error')
  let recent: RecentLink[] | null = null
  if (remember && result.status === 'ok') {
    try {
      recent = await rememberLink(req, result)
    } catch (e) {
      console.error('[link-preview] failed to save recent', e)
    }
  }
  return { result, recent }
}
