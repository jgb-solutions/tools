/**
 * YouTube thumbnails: find the video id in whatever the user pasted, and build the image URLs
 * YouTube serves for every video (https://i.ytimg.com/vi/<id>/<size>.jpg). Those images allow
 * cross-origin requests, so the browser can download them directly.
 */
export const VIDEO_ID_RE = /^[A-Za-z0-9_-]{11}$/

const YOUTUBE_HOSTS = new Set([
  'youtube.com',
  'www.youtube.com',
  'm.youtube.com',
  'music.youtube.com',
  'youtube-nocookie.com',
  'www.youtube-nocookie.com',
  'youtu.be',
  'www.youtu.be',
])

/** Path prefixes whose next segment is the video id, e.g. /shorts/<id>. */
const ID_PATHS = ['shorts', 'embed', 'live', 'v', 'e']

/**
 * Extract the 11-character video id from a URL (watch, youtu.be, shorts, embed, live, mobile,
 * music, nocookie) or a bare id. Returns null when there isn't one.
 */
export function extractYouTubeId(input: string): string | null {
  const raw = input.trim()
  if (VIDEO_ID_RE.test(raw)) return raw

  let url: URL
  try {
    url = new URL(/^[a-z][a-z0-9+.-]*:\/\//i.test(raw) ? raw : `https://${raw}`)
  } catch {
    return null
  }
  if (!YOUTUBE_HOSTS.has(url.hostname.toLowerCase())) return null

  const segments = url.pathname.split('/').filter(Boolean)
  let candidate: string | null | undefined
  if (url.hostname.toLowerCase().endsWith('youtu.be')) candidate = segments[0]
  else if (segments[0] === 'watch') candidate = url.searchParams.get('v')
  else if (ID_PATHS.includes(segments[0])) candidate = segments[1]
  else candidate = url.searchParams.get('v') // e.g. /attribution_link?…&v=…

  return candidate && VIDEO_ID_RE.test(candidate) ? candidate : null
}

export type ThumbSize = {
  key: 'maxresdefault' | 'sddefault' | 'hqdefault' | 'mqdefault' | 'default'
  label: string
  width: number
  height: number
}

/** Largest first. maxresdefault only exists for HD uploads (404 otherwise). */
export const THUMB_SIZES: readonly ThumbSize[] = [
  { key: 'maxresdefault', label: 'Full HD', width: 1280, height: 720 },
  { key: 'sddefault', label: 'Standard', width: 640, height: 480 },
  { key: 'hqdefault', label: 'High', width: 480, height: 360 },
  { key: 'mqdefault', label: 'Medium', width: 320, height: 180 },
  { key: 'default', label: 'Small', width: 120, height: 90 },
]

export const thumbUrl = (id: string, size: ThumbSize['key']) => `https://i.ytimg.com/vi/${id}/${size}.jpg`
export const watchUrl = (id: string) => `https://www.youtube.com/watch?v=${id}`
