import { extractYouTubeId } from './youtube'

/**
 * Thumbnail tool: the video and social sites it supports, how to recognise a link from each, and
 * which image hosts their thumbnails live on. Client-safe (no fetching): the website and the app
 * use it to show the supported sites and to name downloads; the server
 * (./outbound/thumbnail.ts) uses it to decide what it may fetch.
 *
 * A link is only ever matched against these exact hosts, and the server builds the address it
 * fetches from the id it found, never from the pasted link itself (no open fetch).
 */

export const THUMBNAIL_SITES = [
  'youtube',
  'vimeo',
  'dailymotion',
  'tiktok',
  'pinterest',
  'bluesky',
  'loom',
  'streamable',
  'x',
  'kick',
  'linkedin',
  'instagram',
  'facebook',
] as const
export type ThumbnailSite = (typeof THUMBNAIL_SITES)[number]

export const THUMBNAIL_SITE_NAMES: Record<ThumbnailSite, string> = {
  youtube: 'YouTube',
  vimeo: 'Vimeo',
  dailymotion: 'Dailymotion',
  tiktok: 'TikTok',
  pinterest: 'Pinterest',
  bluesky: 'Bluesky',
  loom: 'Loom',
  streamable: 'Streamable',
  x: 'X (Twitter)',
  kick: 'Kick',
  linkedin: 'LinkedIn',
  instagram: 'Instagram',
  facebook: 'Facebook',
}

/** What the server needs to look a link up: the site and the parts it found in the link. */
export type ThumbnailTarget =
  | { site: 'youtube'; id: string }
  | { site: 'vimeo'; id: string; hash: string | null }
  | { site: 'dailymotion'; id: string }
  /** Short links (vm.tiktok.com/<code>, tiktok.com/t/<code>) have no user yet: the server follows `shortUrl` first. */
  | { site: 'tiktok'; id: string; user: string | null; short: boolean; shortUrl: string | null }
  | { site: 'pinterest'; id: string; short: boolean }
  | { site: 'bluesky'; actor: string; rkey: string }
  | { site: 'loom'; id: string }
  | { site: 'streamable'; id: string }
  | { site: 'x'; id: string }
  /** Clips; the channel is only kept to rebuild the link. */
  | { site: 'kick'; id: string; channel: string }
  /** LinkedIn posts are found by their activity, share or ugcPost number. */
  | { site: 'linkedin'; id: string; kind: 'activity' | 'share' | 'ugcPost' }
  /** Instagram posts, reels and IGTV videos, by their shortcode (all open at /p/<code>/). */
  | { site: 'instagram'; id: string }
  /** Facebook videos and reels, by their number (all open at /watch/?v=<id>). */
  | { site: 'facebook'; id: string }

const host = (url: URL) =>
  url.hostname
    .toLowerCase()
    .replace(/^www\./, '')
    .replace(/^m\./, '')
const segs = (url: URL) => url.pathname.split('/').filter(Boolean)

function parseUrl(input: string): URL | null {
  const raw = input.trim()
  if (!raw || raw.length > 2048) return null
  try {
    const url = new URL(/^[a-z][a-z0-9+.-]*:\/\//i.test(raw) ? raw : `https://${raw}`)
    return url.protocol === 'https:' || url.protocol === 'http:' ? url : null
  } catch {
    return null
  }
}

const VIMEO_ID = /^\d{1,12}$/
const VIMEO_HASH = /^[0-9a-f]{6,20}$/i
const DM_ID = /^x[0-9a-z]{4,12}$/i
const TIKTOK_ID = /^\d{8,25}$/
const TIKTOK_USER = /^@[\w.-]{1,40}$/
const TIKTOK_SHORT = /^[A-Za-z0-9_-]{4,20}$/
const PIN_ID = /^\d{5,25}$/
const PIN_SHORT = /^[A-Za-z0-9_-]{4,20}$/
const BSKY_ACTOR = /^(did:plc:[a-z2-7]{24}|did:web:[a-z0-9.-]{1,253}|[a-z0-9][a-z0-9.-]{0,252}\.[a-z]{2,})$/i
const BSKY_RKEY = /^[a-z2-7]{13}$/
const LOOM_ID = /^[0-9a-f]{32}$/
const STREAMABLE_ID = /^[a-z0-9]{3,12}$/i
const X_ID = /^\d{5,25}$/
const X_USER = /^\w{1,15}$/
const KICK_CLIP = /^clip_[0-9A-Z]{26}$/
const KICK_CHANNEL = /^[\w-]{1,40}$/
const LI_ID = /^\d{15,25}$/
const IG_CODE = /^[A-Za-z0-9_-]{5,40}$/
const IG_USER = /^[A-Za-z0-9._]{1,30}$/
const FB_ID = /^\d{8,25}$/
const FB_PAGE = /^[A-Za-z0-9.-]{1,80}$/

/**
 * Find the site and video/post in whatever the user pasted. Returns null when the link isn't from
 * a supported site, or has no video/post in it.
 */
export function detectThumbnailTarget(input: string): ThumbnailTarget | null {
  const yt = extractYouTubeId(input)
  if (yt) return { site: 'youtube', id: yt }
  const url = parseUrl(input)
  if (!url) return null
  const h = host(url)
  const s = segs(url)

  if (h === 'vimeo.com' || h === 'player.vimeo.com') {
    // vimeo.com/<id>[/<hash>], vimeo.com/channels/<name>/<id>, player.vimeo.com/video/<id>?h=<hash>
    const at = s.findIndex((p) => VIMEO_ID.test(p))
    if (at < 0) return null
    const next = s[at + 1]
    const hash = next && VIMEO_HASH.test(next) ? next : url.searchParams.get('h')
    return { site: 'vimeo', id: s[at], hash: hash && VIMEO_HASH.test(hash) ? hash : null }
  }
  if (h === 'dailymotion.com' || h === 'dai.ly' || h === 'geo.dailymotion.com') {
    // dailymotion.com/video/<id>, dai.ly/<id>, dailymotion.com/embed/video/<id>, geo…/player.html?video=<id>
    const at = s.indexOf('video')
    const id = h === 'dai.ly' ? s[0] : at >= 0 ? s[at + 1] : url.searchParams.get('video')
    // Ids can carry a title after an underscore in old links: /video/x7tgad0_some-title
    const clean = id?.split('_')[0]
    return clean && DM_ID.test(clean) ? { site: 'dailymotion', id: clean } : null
  }
  if (h === 'tiktok.com') {
    // tiktok.com/@user/video/<id> or /@user/photo/<id>; tiktok.com/t/<code> is a short link
    const at = s.findIndex((p) => p === 'video' || p === 'photo')
    if (at > 0 && TIKTOK_USER.test(s[at - 1]) && TIKTOK_ID.test(s[at + 1] ?? ''))
      return { site: 'tiktok', id: s[at + 1], user: s[at - 1], short: false, shortUrl: null }
    if (s[0] === 't' && TIKTOK_SHORT.test(s[1] ?? ''))
      return { site: 'tiktok', id: s[1], user: null, short: true, shortUrl: `https://www.tiktok.com/t/${s[1]}/` }
    return null
  }
  if (h === 'vm.tiktok.com' || h === 'vt.tiktok.com') {
    return TIKTOK_SHORT.test(s[0] ?? '') ? { site: 'tiktok', id: s[0], user: null, short: true, shortUrl: `https://${h}/${s[0]}/` } : null
  }
  if (/^([a-z]{2}\.)?pinterest\.(com|[a-z]{2}|co\.uk|com\.[a-z]{2})$/.test(h)) {
    return s[0] === 'pin' && PIN_ID.test(s[1] ?? '') ? { site: 'pinterest', id: s[1], short: false } : null
  }
  if (h === 'pin.it') return PIN_SHORT.test(s[0] ?? '') ? { site: 'pinterest', id: s[0], short: true } : null
  if (h === 'bsky.app') {
    // bsky.app/profile/<handle or did>/post/<rkey>
    return s[0] === 'profile' && s[2] === 'post' && BSKY_ACTOR.test(s[1] ?? '') && BSKY_RKEY.test(s[3] ?? '')
      ? { site: 'bluesky', actor: s[1].toLowerCase(), rkey: s[3] }
      : null
  }
  if (h === 'loom.com') {
    // loom.com/share/<id> or loom.com/embed/<id>
    return (s[0] === 'share' || s[0] === 'embed') && LOOM_ID.test(s[1] ?? '') ? { site: 'loom', id: s[1] } : null
  }
  if (h === 'streamable.com') {
    // streamable.com/<id>, streamable.com/e/<id>, streamable.com/o/<id>
    const id = s[0] === 'e' || s[0] === 'o' ? s[1] : s[0]
    return id && s.length <= 2 && STREAMABLE_ID.test(id) ? { site: 'streamable', id } : null
  }
  if (h === 'x.com' || h === 'twitter.com' || h === 'mobile.twitter.com' || h === 'mobile.x.com') {
    // x.com/<user>/status/<id>[/photo/1], x.com/i/status/<id>, x.com/i/web/status/<id>
    const at = s.indexOf('status')
    const owner = at === 1 ? s[0] : at === 2 && s[0] === 'i' && s[1] === 'web' ? 'i' : null
    return owner && (owner === 'i' || X_USER.test(owner)) && X_ID.test(s[at + 1] ?? '') ? { site: 'x', id: s[at + 1] } : null
  }
  if (h === 'kick.com') {
    // kick.com/<channel>/clips/<clip id> or kick.com/<channel>?clip=<clip id>
    const clip = s[1] === 'clips' ? s[2] : s.length === 1 ? url.searchParams.get('clip') : null
    return KICK_CHANNEL.test(s[0] ?? '') && clip && KICK_CLIP.test(clip) ? { site: 'kick', id: clip, channel: s[0] } : null
  }
  if (h === 'linkedin.com' || /^[a-z]{2}\.linkedin\.com$/.test(h)) {
    // linkedin.com/posts/<slug>-activity-<id>-<code>, linkedin.com/feed/update/urn:li:<kind>:<id>
    if (s[0] === 'posts' && s[1]) {
      const m = s[1].match(/-(activity|share|ugcPost)-(\d{15,25})(-|$)/)
      return m && LI_ID.test(m[2]) ? { site: 'linkedin', id: m[2], kind: m[1] as 'activity' | 'share' | 'ugcPost' } : null
    }
    if ((s[0] === 'feed' && s[1] === 'update') || (s[0] === 'embed' && s[1] === 'feed' && s[2] === 'update')) {
      const m = decodeURIComponent(s[s[0] === 'embed' ? 3 : 2] ?? '').match(/^urn:li:(activity|share|ugcPost):(\d{15,25})$/)
      return m ? { site: 'linkedin', id: m[2], kind: m[1] as 'activity' | 'share' | 'ugcPost' } : null
    }
    return null
  }
  if (h === 'instagram.com') {
    // instagram.com/p/<code>/, /reel/<code>/, /reels/<code>/, /tv/<code>/, or /<user>/p|reel/<code>/
    const kinds = ['p', 'reel', 'reels', 'tv']
    const at = kinds.includes(s[0] ?? '') ? 0 : IG_USER.test(s[0] ?? '') && kinds.includes(s[1] ?? '') ? 1 : -1
    const code = at >= 0 ? s[at + 1] : undefined
    return code && IG_CODE.test(code) ? { site: 'instagram', id: code } : null
  }
  if (h === 'facebook.com' || h === 'web.facebook.com') {
    // facebook.com/watch/?v=<id>, /<page>/videos/[<slug>/]<id>, /reel/<id>
    if (s[0] === 'watch') {
      const v = url.searchParams.get('v')
      return s.length === 1 && v && FB_ID.test(v) ? { site: 'facebook', id: v } : null
    }
    if (s[0] === 'reel') return FB_ID.test(s[1] ?? '') ? { site: 'facebook', id: s[1] } : null
    if (FB_PAGE.test(s[0] ?? '') && s[1] === 'videos') {
      const id = s.length === 3 ? s[2] : s.length === 4 ? s[3] : undefined
      return id && FB_ID.test(id) ? { site: 'facebook', id } : null
    }
    return null
  }
  return null
}

/**
 * A clean link to the video or post, rebuilt from what detectThumbnailTarget found (no tracking
 * parameters). detectThumbnailTarget(thumbnailPageLink(t)) gives `t` back, so a Recent entry can
 * look the same video up again through the normal path.
 */
export function thumbnailPageLink(t: ThumbnailTarget): string {
  switch (t.site) {
    case 'youtube':
      return `https://www.youtube.com/watch?v=${t.id}`
    case 'vimeo':
      return `https://vimeo.com/${t.id}${t.hash ? `/${t.hash}` : ''}`
    case 'dailymotion':
      return `https://www.dailymotion.com/video/${t.id}`
    case 'tiktok':
      return t.short || !t.user ? (t.shortUrl ?? `https://www.tiktok.com/t/${t.id}/`) : `https://www.tiktok.com/${t.user}/video/${t.id}`
    case 'pinterest':
      return t.short ? `https://pin.it/${t.id}` : `https://www.pinterest.com/pin/${t.id}/`
    case 'bluesky':
      return `https://bsky.app/profile/${t.actor}/post/${t.rkey}`
    case 'loom':
      return `https://www.loom.com/share/${t.id}`
    case 'streamable':
      return `https://streamable.com/${t.id}`
    case 'x':
      return `https://x.com/i/status/${t.id}`
    case 'kick':
      return `https://kick.com/${t.channel}/clips/${t.id}`
    case 'linkedin':
      return `https://www.linkedin.com/feed/update/urn:li:${t.kind}:${t.id}/`
    case 'instagram':
      return `https://www.instagram.com/p/${t.id}/`
    case 'facebook':
      return `https://www.facebook.com/watch/?v=${t.id}`
  }
}

/** True when the pasted text looks like a link from a site we don't support yet (for the message). */
export function looksLikeLink(input: string): boolean {
  const url = parseUrl(input)
  return !!url && url.hostname.includes('.')
}

/**
 * The image hosts thumbnails are served from. The download proxy fetches nothing else, and every
 * redirect hop is checked against this list too. Returns the site the host belongs to.
 */
export function thumbnailSiteForImageHost(hostname: string): ThumbnailSite | null {
  const h = hostname.toLowerCase()
  for (const [site, test] of IMAGE_HOSTS) if (typeof test === 'string' ? h === test : test.test(h)) return site
  return null
}

export const isThumbnailImageHost = (hostname: string): boolean => thumbnailSiteForImageHost(hostname) !== null

const IMAGE_HOSTS: readonly (readonly [ThumbnailSite, string | RegExp])[] = [
  ['youtube', 'i.ytimg.com'],
  ['vimeo', 'i.vimeocdn.com'],
  ['dailymotion', /^s[12]\.dmcdn\.net$/],
  ['pinterest', 'i.pinimg.com'],
  ['loom', 'cdn.loom.com'],
  ['streamable', /^cdn-cf-[a-z]+\.streamable\.com$/],
  ['bluesky', 'video.bsky.app'],
  ['bluesky', 'cdn.bsky.app'],
  ['tiktok', /^p\d{1,2}-[a-z0-9-]{1,30}\.tiktokcdn(-us|-eu)?\.com$/],
  ['x', 'pbs.twimg.com'],
  ['kick', 'clips.kick.com'],
  ['linkedin', 'media.licdn.com'],
  ['instagram', /^scontent(-[a-z0-9]{1,12}-\d{1,2})?\.cdninstagram\.com$/],
  ['facebook', /^scontent(-[a-z0-9]{1,12}-\d{1,2})?\.xx\.fbcdn\.net$/],
]

/** A safe file name for a downloaded thumbnail: `<site>-<id>-<w>x<h>.<ext>`. */
export function thumbnailFileName(site: ThumbnailSite, id: string, width: number | null, height: number | null, ext = 'jpg'): string {
  const clean = id.replace(/[^A-Za-z0-9_-]/g, '').slice(0, 40) || 'image'
  const size = width && height ? `-${width}x${height}` : ''
  return `${site}-${clean}${size}.${ext}`
}
