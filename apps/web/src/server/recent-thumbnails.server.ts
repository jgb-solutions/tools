import { RecentThumbnailSchema, RecentVideoSchema, type RecentThumbnail, type RecentVideo } from '@jgb/core/api'
import { detectThumbnailTarget, thumbnailPageLink, type ThumbnailTarget } from '@jgb/core/thumbnail-sites'
import * as z from 'zod'
import { ensureDeviceId, readDeviceId } from './device'
import { recordUsage } from './record-usage'
import type { RequestScope } from './request'
import { readToolState, writeToolState } from './tool-state'

/**
 * Thumbnail tool: this browser's Recent thumbnails, from every site, stored in the generic
 * per-device `tool_state` table (tool 'thumbnail', key 'recent') as one small list. The device is
 * the anonymous cookie, no account. Only the site, the video or post id, a clean link to it, its
 * title and author are kept: never an image address (some sites' image links expire).
 *
 * Before every site had a Recent list, only YouTube videos were kept (tool 'youtube', key
 * 'recent'); that list is read as YouTube entries until the device saves or clears, which moves it
 * over and empties the old one. The `youtube.recent.*` procedures (kept for the released app) read
 * and write the same list.
 * Called by the RPC router (src/server/rpc/router.ts), which also applies the rate limit.
 */
const TOOL = 'thumbnail'
const KEY = 'recent'
const LEGACY_TOOL = 'youtube'
const MAX_RECENT = 12

function validItems<T>(list: unknown, schema: z.ZodType<T>): T[] {
  const parsed = z.array(z.unknown()).safeParse(list)
  if (!parsed.success) return []
  return parsed.data.flatMap((item) => {
    const entry = schema.safeParse(item)
    return entry.success ? [entry.data] : []
  })
}

const youtubeEntry = (v: RecentVideo): RecentThumbnail => ({
  site: 'youtube',
  id: v.id,
  link: thumbnailPageLink({ site: 'youtube', id: v.id }),
  title: v.title,
  author: v.channel,
  at: v.at,
})

/** This device's list (stored lists are re-validated on the way out), and whether it still sits in the old YouTube-only place. */
async function load(deviceId: string): Promise<{ list: RecentThumbnail[]; legacy: boolean }> {
  const stored = await readToolState(deviceId, TOOL, KEY)
  if (stored !== null) return { list: validItems(stored, RecentThumbnailSchema).slice(0, MAX_RECENT), legacy: false }
  const old = await readToolState(deviceId, LEGACY_TOOL, KEY)
  return { list: validItems(old, RecentVideoSchema).slice(0, MAX_RECENT).map(youtubeEntry), legacy: old !== null }
}

async function store(deviceId: string, list: RecentThumbnail[], legacy: boolean) {
  await writeToolState(deviceId, TOOL, KEY, list)
  // The old list has moved over: empty it, so nothing is kept twice.
  if (legacy) await writeToolState(deviceId, LEGACY_TOOL, KEY, [])
}

const postId = (t: ThumbnailTarget) => (t.site === 'bluesky' ? t.rkey : t.id)

export async function recentThumbnails(req: RequestScope): Promise<RecentThumbnail[]> {
  const deviceId = readDeviceId(req)
  return deviceId ? (await load(deviceId)).list : []
}

/**
 * Remember a looked-up link for this browser (newest first, de-duplicated). The site and id come
 * from the link itself, and the stored link is rebuilt from them (no tracking parameters); a link
 * from an unsupported site changes nothing.
 */
export async function saveRecentThumbnail(
  req: RequestScope,
  input: { link: string; title: string | null; author: string | null },
): Promise<RecentThumbnail[]> {
  const target = detectThumbnailTarget(input.link)
  if (!target) return recentThumbnails(req)
  const deviceId = await ensureDeviceId(req)
  const { list, legacy } = await load(deviceId)
  const entry: RecentThumbnail = {
    site: target.site,
    id: postId(target),
    link: thumbnailPageLink(target),
    title: input.title,
    author: input.author,
    at: new Date().toISOString(),
  }
  const next = [entry, ...list.filter((e) => e.link !== entry.link)].slice(0, MAX_RECENT)
  await store(deviceId, next, legacy)
  // Other sites' lookups are counted by thumbnail.lookup; YouTube's happen in the browser.
  if (entry.site === 'youtube') await recordUsage(req.headers, 'youtube', 'lookup')
  return next
}

export async function clearRecentThumbnails(req: RequestScope): Promise<void> {
  const deviceId = readDeviceId(req)
  if (!deviceId) return
  const { legacy } = await load(deviceId)
  await store(deviceId, [], legacy)
  await recordUsage(req.headers, 'youtube', 'clear_history')
}

// ── youtube.recent.* (the released app's procedures): the YouTube entries of the same list ──

const toVideo = (e: RecentThumbnail): RecentVideo => ({ id: e.id, title: e.title, channel: e.author, at: e.at })
const videosOnly = (list: RecentThumbnail[]) => list.filter((e) => e.site === 'youtube').map(toVideo)

export async function recentVideos(req: RequestScope): Promise<RecentVideo[]> {
  return videosOnly(await recentThumbnails(req))
}

export async function saveRecentVideo(
  req: RequestScope,
  video: { id: string; title: string | null; channel: string | null },
): Promise<RecentVideo[]> {
  const link = thumbnailPageLink({ site: 'youtube', id: video.id })
  return videosOnly(await saveRecentThumbnail(req, { link, title: video.title, author: video.channel }))
}

export async function clearRecentVideos(req: RequestScope): Promise<void> {
  await clearRecentThumbnails(req)
}
