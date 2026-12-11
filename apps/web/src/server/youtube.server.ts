import { RecentVideoSchema, type RecentVideo } from '@jgb/core/api'
import * as z from 'zod'
import { ensureDeviceId, readDeviceId } from './device'
import { recordUsage } from './record-usage'
import type { RequestScope } from './request'
import { readToolState, writeToolState } from './tool-state'

/**
 * YouTube thumbnail tool: this browser's recently viewed videos, stored in the generic per-device
 * `tool_state` table (tool 'youtube', key 'recent'). The device is the anonymous cookie, no account.
 * Only the video id, title and channel are kept; the images themselves always come from YouTube.
 * Called by the RPC router (src/server/rpc/router.ts), which also applies the rate limit.
 */
const TOOL = 'youtube'
const KEY = 'recent'
const MAX_RECENT = 12

/** Stored lists are re-validated on the way out: anything malformed is dropped. */
function sanitize(list: unknown): RecentVideo[] {
  const parsed = z.array(z.unknown()).safeParse(list)
  if (!parsed.success) return []
  return parsed.data
    .flatMap((item) => {
      const entry = RecentVideoSchema.safeParse(item)
      return entry.success ? [entry.data] : []
    })
    .slice(0, MAX_RECENT)
}

export async function recentVideos(req: RequestScope): Promise<RecentVideo[]> {
  const deviceId = readDeviceId(req)
  return deviceId ? sanitize(await readToolState(deviceId, TOOL, KEY)) : []
}

/** Remember a looked-up video for this browser (newest first, de-duplicated) and count the use. */
export async function saveRecentVideo(
  req: RequestScope,
  video: { id: string; title: string | null; channel: string | null },
): Promise<RecentVideo[]> {
  const deviceId = await ensureDeviceId(req)
  const current = sanitize(await readToolState(deviceId, TOOL, KEY))
  const next = [{ ...video, at: new Date().toISOString() }, ...current.filter((v) => v.id !== video.id)].slice(0, MAX_RECENT)
  await writeToolState(deviceId, TOOL, KEY, next)
  await recordUsage(req.headers, 'youtube', 'lookup')
  return next
}

export async function clearRecentVideos(req: RequestScope): Promise<void> {
  const deviceId = readDeviceId(req)
  if (!deviceId) return
  await writeToolState(deviceId, TOOL, KEY, [])
  await recordUsage(req.headers, 'youtube', 'clear_history')
}
