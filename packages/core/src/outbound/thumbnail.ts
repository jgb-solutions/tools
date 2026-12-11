import type { ThumbnailImage, ThumbnailResult } from '../api'
import { detectThumbnailTarget, isThumbnailImageHost, type ThumbnailSite, type ThumbnailTarget } from '../thumbnail-sites'
import { THUMB_SIZES, thumbUrl, watchUrl } from '../youtube'
import { readTextCapped, safeFetch, type Fetcher } from './safe-fetch'
import { SITE_URL } from './site-url'

/**
 * Thumbnail tool, server side: look a link up on its site's official API (oEmbed or the site's
 * public API; the page's share image only for TikTok, LinkedIn, Instagram and Facebook) and fetch a thumbnail for download.
 *
 * Every request goes to a fixed address on the site's own API host, built from the id found in
 * the link (src/thumbnail-sites.ts), never to the pasted address itself, and each request and
 * redirect hop is checked against that site's host list and the private-address check
 * (safeFetch). The download proxy only fetches from the sites' image hosts.
 */

const LOOKUP_TIMEOUT_MS = 8_000
const IMAGE_TIMEOUT_MS = 10_000
const MAX_JSON_BYTES = 512 * 1024
const MAX_HTML_BYTES = 1024 * 1024
export const MAX_THUMBNAIL_BYTES = 10 * 1024 * 1024
const USER_AGENT = `Mozilla/5.0 (compatible; JGBToolsThumbnail/1.0; +${SITE_URL}/thumbnail)`
// TikTok only serves its share tags to the crawlers it knows; identify as one, honestly.
const CRAWLER_AGENT = `facebookexternalhit/1.1 (compatible; JGBToolsThumbnail/1.0; +${SITE_URL}/thumbnail)`

/** Where lookups are kept for a while (the site passes the Workers Cache API). */
export type ThumbnailCache = {
  get(key: string): Promise<ThumbnailResult | null>
  put(key: string, value: ThumbnailResult, ttlSec: number): Promise<void>
}

type Options = { fetcher?: Fetcher; cache?: ThumbnailCache }

/** Thrown inside a lookup: the site said there's no such video or post. */
class NotFound extends Error {}

const hosts = (...list: string[]) => {
  const set = new Set(list)
  return (h: string) => set.has(h.toLowerCase())
}

async function getText(url: string, allowHost: (h: string) => boolean, opts: Options, userAgent = USER_AGENT, max = MAX_JSON_BYTES) {
  const { response, url: finalUrl } = await safeFetch(new URL(url), {
    userAgent,
    timeoutMs: LOOKUP_TIMEOUT_MS,
    accept: 'application/json, text/html;q=0.9',
    allowHost,
    fetcher: opts.fetcher,
  })
  if ([400, 401, 403, 404, 410].includes(response.status)) {
    await response.body?.cancel()
    throw new NotFound()
  }
  if (!response.ok) {
    await response.body?.cancel()
    throw new Error(`the site answered HTTP ${response.status}.`)
  }
  return { text: await readTextCapped(response, max), finalUrl }
}

async function getJson(url: string, allowHost: (h: string) => boolean, opts: Options): Promise<Record<string, unknown>> {
  const { text } = await getText(url, allowHost, opts)
  try {
    const value: unknown = JSON.parse(text)
    if (value && typeof value === 'object' && !Array.isArray(value)) return value as Record<string, unknown>
  } catch {
    // fall through
  }
  throw new Error('the site sent an answer we could not read.')
}

const str = (v: unknown, max = 200): string | null => (typeof v === 'string' && v.trim() ? v.trim().slice(0, max) : null)
const num = (v: unknown): number | null => {
  const n = typeof v === 'string' ? Number(v) : v
  return typeof n === 'number' && Number.isFinite(n) && n > 0 && n < 100_000 ? Math.round(n) : null
}
const get = (obj: unknown, ...path: string[]): unknown =>
  path.reduce<unknown>((o, k) => (o && typeof o === 'object' ? (o as Record<string, unknown>)[k] : undefined), obj)

/** Only https images on the sites' image hosts are passed on. */
function imageUrl(v: unknown): string | null {
  const s = str(v, 2048)
  if (!s) return null
  try {
    const url = new URL(s.replace(/&amp;/g, '&'))
    return url.protocol === 'https:' && isThumbnailImageHost(url.hostname) ? url.toString() : null
  } catch {
    return null
  }
}

function sizeLabel(width: number | null, height: number | null): string {
  const short = width && height ? Math.min(width, height) : (height ?? width)
  if (!short) return 'Original'
  if (short >= 1080) return 'Full HD'
  if (short >= 720) return 'HD'
  if (short >= 480) return 'Standard'
  if (short >= 240) return 'Medium'
  return 'Small'
}

const image = (url: string, width: number | null, height: number | null, label = sizeLabel(width, height)): ThumbnailImage => ({
  url,
  width,
  height,
  label,
})

/** Does this image exist? (Some sizes only exist for some videos.) */
async function exists(url: string, opts: Options): Promise<boolean> {
  try {
    const { response } = await safeFetch(new URL(url), {
      userAgent: USER_AGENT,
      timeoutMs: LOOKUP_TIMEOUT_MS,
      accept: 'image/*',
      allowHost: isThumbnailImageHost,
      fetcher: opts.fetcher,
    })
    await response.body?.cancel()
    return response.ok && (response.headers.get('content-type') ?? '').startsWith('image/')
  } catch {
    return false
  }
}

/** A page's <meta property|name="…" content="…"> value, either attribute order. */
function metaTag(page: string, prop: string): string | null {
  const p = prop.replace(/[.:]/g, '\\$&')
  return (
    page.match(new RegExp(`<meta[^>]+(?:property|name)=["']${p}["'][^>]*content=["']([^"']+)`, 'i'))?.[1] ??
    page.match(new RegExp(`<meta[^>]+content=["']([^"']+)["'][^>]*(?:property|name)=["']${p}["']`, 'i'))?.[1] ??
    null
  )
}

const decodeEntities = (v: string | null) =>
  v
    ?.replace(/&quot;/g, '"')
    .replace(/&#(x[0-9a-f]{1,6}|\d{1,7});/gi, (all, code: string) => {
      const n = code[0].toLowerCase() === 'x' ? parseInt(code.slice(1), 16) : Number(code)
      return n > 0 && n <= 0x10ffff && (n < 0xd800 || n > 0xdfff) ? String.fromCodePoint(n) : all
    })
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&amp;/g, '&') ?? null

type Found = { id: string; title: string | null; author: string | null; images: ThumbnailImage[] }

async function youtube(id: string, opts: Options): Promise<Found> {
  const checks = await Promise.all(THUMB_SIZES.map((s) => exists(thumbUrl(id, s.key), opts)))
  const images = THUMB_SIZES.filter((_, i) => checks[i]).map((s) => image(thumbUrl(id, s.key), s.width, s.height, s.label))
  if (images.length === 0) throw new NotFound()
  // Title and channel are extras: a private or non-embeddable video still has thumbnails.
  let meta: Record<string, unknown> = {}
  try {
    meta = await getJson(
      `https://www.youtube.com/oembed?format=json&url=${encodeURIComponent(watchUrl(id))}`,
      hosts('www.youtube.com'),
      opts,
    )
  } catch {
    // keep the images
  }
  return { id, title: str(meta.title), author: str(meta.author_name, 120), images }
}

async function vimeo(t: Extract<ThumbnailTarget, { site: 'vimeo' }>, opts: Options): Promise<Found> {
  const page = `https://vimeo.com/${t.id}${t.hash ? `/${t.hash}` : ''}`
  // width=1920 asks for the largest thumbnail Vimeo has (it never sends more than the original).
  const data = await getJson(`https://vimeo.com/api/oembed.json?width=1920&url=${encodeURIComponent(page)}`, hosts('vimeo.com'), opts)
  const url = imageUrl(data.thumbnail_url)
  const w = num(data.thumbnail_width)
  const h = num(data.thumbnail_height)
  if (!url) throw new NotFound()
  const images = [image(url, w, h)]
  // Vimeo's image host resizes on request: <base>_<w>x<h>.
  const base = url.split('?')[0].replace(/_\d+(x\d+)?$/, '')
  if (w && h && base !== url.split('?')[0]) {
    for (const width of [640, 295]) {
      if (width < w) images.push(image(`${base}_${width}x${Math.round((width * h) / w)}`, width, Math.round((width * h) / w)))
    }
  }
  return { id: t.id, title: str(data.title), author: str(data.author_name, 120), images }
}

const DM_SIZES = [1080, 720, 480, 360, 240, 120] as const

async function dailymotion(id: string, opts: Options): Promise<Found> {
  const fields = ['id', 'title', 'owner.screenname', 'aspect_ratio', ...DM_SIZES.map((s) => `thumbnail_${s}_url`)].join(',')
  const data = await getJson(`https://api.dailymotion.com/video/${id}?fields=${fields}`, hosts('api.dailymotion.com'), opts)
  const ratio = typeof data.aspect_ratio === 'number' && data.aspect_ratio > 0 ? data.aspect_ratio : null
  const seen = new Set<string>()
  const images: ThumbnailImage[] = []
  for (const h of DM_SIZES) {
    const url = imageUrl(data[`thumbnail_${h}_url`])
    if (!url || seen.has(url)) continue
    seen.add(url)
    images.push(image(url, ratio ? Math.round(h * ratio) : null, h))
  }
  if (images.length === 0) throw new NotFound()
  return { id, title: str(data.title), author: str(data['owner.screenname'], 120), images }
}

const TIKTOK_HOSTS = hosts('www.tiktok.com', 'tiktok.com', 'vm.tiktok.com', 'vt.tiktok.com', 'm.tiktok.com')

async function tiktok(t: Extract<ThumbnailTarget, { site: 'tiktok' }>, opts: Options): Promise<Found> {
  let video = t.short ? null : { id: t.id, user: t.user }
  let page: string | null = null
  if (!video) {
    // A short link redirects to the video's page: follow it (TikTok's hosts only).
    if (!t.shortUrl) throw new NotFound()
    const { text, finalUrl } = await getText(t.shortUrl, TIKTOK_HOSTS, opts, CRAWLER_AGENT, MAX_HTML_BYTES)
    const found = detectThumbnailTarget(finalUrl.toString())
    if (found?.site !== 'tiktok' || found.short) throw new NotFound()
    video = { id: found.id, user: found.user }
    page = text
  }
  const canonical = `https://www.tiktok.com/${video.user}/video/${video.id}`
  const meta = await getJson(`https://www.tiktok.com/oembed?url=${encodeURIComponent(canonical)}`, hosts('www.tiktok.com'), opts)
  let url = imageUrl(meta.thumbnail_url)
  let w = num(meta.thumbnail_width)
  let h = num(meta.thumbnail_height)
  if (!url) {
    // oEmbed no longer sends a thumbnail; the page's share image is the cover.
    page ??= (await getText(canonical, TIKTOK_HOSTS, opts, CRAWLER_AGENT, MAX_HTML_BYTES)).text
    url = imageUrl(metaTag(page, 'og:image'))
    w = num(metaTag(page, 'og:image:width'))
    h = num(metaTag(page, 'og:image:height'))
  }
  if (!url) throw new Error('TikTok did not send a cover image for this video.')
  return { id: video.id, title: str(meta.title), author: str(meta.author_name, 120), images: [image(url, w, h, 'Cover')] }
}

const PINTEREST_HOSTS = hosts('pin.it', 'api.pinterest.com', 'www.pinterest.com', 'pinterest.com')
const PIN_SIZES = ['originals', '736x', '474x', '236x'] as const

async function pinterest(t: Extract<ThumbnailTarget, { site: 'pinterest' }>, opts: Options): Promise<Found> {
  let id = t.id
  if (t.short) {
    const { finalUrl } = await getText(`https://pin.it/${t.id}`, PINTEREST_HOSTS, opts, USER_AGENT, MAX_HTML_BYTES)
    const found = detectThumbnailTarget(finalUrl.toString())
    if (found?.site !== 'pinterest' || found.short) throw new NotFound()
    id = found.id
  }
  const data = await getJson(
    `https://www.pinterest.com/oembed.json?url=${encodeURIComponent(`https://www.pinterest.com/pin/${id}/`)}`,
    hosts('www.pinterest.com'),
    opts,
  )
  const url = imageUrl(data.thumbnail_url)
  if (!url) throw new NotFound()
  const tw = num(data.thumbnail_width)
  const th = num(data.thumbnail_height)
  const match = url.match(/^(https:\/\/i\.pinimg\.com\/)[^/]+(\/.+)$/)
  if (!match || !tw || !th) return { id, title: str(data.title), author: str(data.author_name, 120), images: [image(url, tw, th)] }
  // i.pinimg.com serves each pin at fixed widths, and the original upload.
  const candidates = PIN_SIZES.map((size) => {
    const width = size === 'originals' ? null : Number(size.slice(0, -1))
    return { url: `${match[1]}${size}${match[2]}`, width, height: width ? Math.round((width * th) / tw) : null, size }
  })
  const ok = await Promise.all(candidates.map((c) => (c.size === '236x' ? Promise.resolve(true) : exists(c.url, opts))))
  const images = candidates
    .filter((_, i) => ok[i])
    .map((c) => image(c.url, c.width, c.height, c.size === 'originals' ? 'Original' : sizeLabel(c.width, c.height)))
  return { id, title: str(data.title), author: str(data.author_name, 120), images }
}

async function bluesky(t: Extract<ThumbnailTarget, { site: 'bluesky' }>, opts: Options): Promise<Found> {
  const uri = `at://${t.actor}/app.bsky.feed.post/${t.rkey}`
  const data = await getJson(
    `https://public.api.bsky.app/xrpc/app.bsky.feed.getPostThread?depth=0&parentHeight=0&uri=${encodeURIComponent(uri)}`,
    hosts('public.api.bsky.app'),
    opts,
  )
  const post = get(data, 'thread', 'post')
  let embed = get(post, 'embed')
  if (get(embed, '$type') === 'app.bsky.embed.recordWithMedia#view') embed = get(embed, 'media')
  const type = get(embed, '$type')
  const ratio = (v: unknown) => [num(get(v, 'aspectRatio', 'width')), num(get(v, 'aspectRatio', 'height'))] as const
  const images: ThumbnailImage[] = []
  if (type === 'app.bsky.embed.video#view') {
    const url = imageUrl(get(embed, 'thumbnail'))
    const [w, h] = ratio(embed)
    // aspectRatio is a ratio, not pixels: keep it only for the label's shape.
    if (url) images.push(image(url, null, null, w && h ? (w >= h ? 'Video cover' : 'Video cover (vertical)') : 'Video cover'))
  } else if (type === 'app.bsky.embed.images#view') {
    const list = get(embed, 'images')
    if (Array.isArray(list)) {
      list.slice(0, 4).forEach((img, i) => {
        const url = imageUrl(get(img, 'fullsize'))
        if (url) images.push(image(url, null, null, list.length > 1 ? `Image ${i + 1}` : 'Image'))
      })
    }
  } else if (type === 'app.bsky.embed.external#view') {
    const url = imageUrl(get(embed, 'external', 'thumb'))
    if (url) images.push(image(url, null, null, 'Link image'))
  }
  if (images.length === 0) throw new NotFound()
  return {
    id: t.rkey,
    title: str(get(post, 'record', 'text'), 140),
    author: str(get(post, 'author', 'displayName'), 120) ?? str(get(post, 'author', 'handle'), 120),
    images,
  }
}

async function oembedSingle(site: 'loom' | 'streamable', id: string, opts: Options): Promise<Found> {
  const endpoint =
    site === 'loom'
      ? `https://www.loom.com/v1/oembed?url=${encodeURIComponent(`https://www.loom.com/share/${id}`)}`
      : `https://api.streamable.com/oembed.json?url=${encodeURIComponent(`https://streamable.com/${id}`)}`
  const data = await getJson(endpoint, hosts(new URL(endpoint).hostname), opts)
  const url = imageUrl(data.thumbnail_url)
  if (!url) throw new NotFound()
  const w = num(data.thumbnail_width) ?? num(data.width)
  const h = num(data.thumbnail_height) ?? num(data.height)
  return { id, title: str(data.title), author: str(data.author_name, 120), images: [image(url, w, h)] }
}

/**
 * X: the public syndication service that X's own embedded posts use (no account or key). Its
 * `token` is derived from the post id, the same way X's embed script does it.
 */
const xToken = (id: string) => ((Number(id) / 1e15) * Math.PI).toString(36).replace(/(0+|\.)/g, '')
/** pbs.twimg.com serves each image at named sizes (longest side in pixels; orig = as uploaded). */
const X_SIZES = [
  ['large', 2048, 'Large'],
  ['medium', 1200, 'Medium'],
  ['small', 680, 'Small'],
] as const

async function x(id: string, opts: Options): Promise<Found> {
  const data = await getJson(
    `https://cdn.syndication.twimg.com/tweet-result?id=${id}&token=${xToken(id)}&lang=en`,
    hosts('cdn.syndication.twimg.com'),
    opts,
  )
  if (get(data, '__typename') === 'TweetTombstone' || !get(data, 'id_str')) throw new NotFound()
  const media = get(data, 'mediaDetails')
  const images: ThumbnailImage[] = []
  if (Array.isArray(media)) {
    const many = media.length > 1
    media.slice(0, 4).forEach((m, i) => {
      const url = imageUrl(get(m, 'media_url_https'))
      if (!url) return
      const w = num(get(m, 'original_info', 'width'))
      const h = num(get(m, 'original_info', 'height'))
      const kind = get(m, 'type') === 'photo' ? 'Image' : 'Video cover'
      const name = many ? `${kind} ${i + 1}` : kind
      const file = url.split('?')[0].match(/^(.+)\.(jpg|png|webp)$/)
      if (!file) return void images.push(image(url, w, h, name))
      const sized = (size: string) => `${file[1]}?format=${file[2]}&name=${size}`
      images.push(image(sized('orig'), w, h, `${name} (Original)`))
      const longest = Math.max(w ?? 0, h ?? 0)
      for (const [size, max, label] of X_SIZES) {
        if (!w || !h || longest <= max) continue
        const scale = max / longest
        images.push(image(sized(size), Math.round(w * scale), Math.round(h * scale), `${name} (${label})`))
      }
    })
  }
  if (images.length === 0) {
    // A link card's picture, when the post has no media of its own.
    const card = imageUrl(get(data, 'card', 'binding_values', 'thumbnail_image_large', 'image_value', 'url'))
    if (card) images.push(image(card, null, null, 'Link image'))
  }
  if (images.length === 0) throw new NotFound()
  return { id, title: str(get(data, 'text'), 140), author: str(get(data, 'user', 'name'), 120), images }
}

/** Kick: clips, from Kick's public web API (the one kick.com's own pages call). */
async function kick(id: string, opts: Options): Promise<Found> {
  const data = await getJson(`https://kick.com/api/v2/clips/${id}`, hosts('kick.com'), opts)
  const clip = get(data, 'clip')
  const url = imageUrl(get(clip, 'thumbnail_url'))
  if (!url) throw new NotFound()
  return {
    id,
    title: str(get(clip, 'title')),
    author: str(get(clip, 'channel', 'username'), 120) ?? str(get(clip, 'creator', 'username'), 120),
    images: [image(url, null, null, 'Clip cover')],
  }
}

/** LinkedIn: a public post's share image (its page's og:image), from the post's fixed address. */
async function linkedin(t: Extract<ThumbnailTarget, { site: 'linkedin' }>, opts: Options): Promise<Found> {
  const { text, finalUrl } = await getText(
    `https://www.linkedin.com/feed/update/urn:li:${t.kind}:${t.id}/`,
    hosts('www.linkedin.com'),
    opts,
    USER_AGENT,
    MAX_HTML_BYTES,
  )
  // A post that isn't public sends visitors to the sign-in page instead.
  if (!finalUrl.pathname.startsWith('/feed/update/')) throw new NotFound()
  const url = imageUrl(decodeEntities(metaTag(text, 'og:image')))
  if (!url) throw new NotFound()
  const title = decodeEntities(metaTag(text, 'og:title'))
  const at = title?.lastIndexOf(' | ') ?? -1
  return {
    id: t.id,
    title: str(at > 0 ? title?.slice(0, at) : title, 140),
    author: null,
    images: [image(url, null, null, 'Share image')],
  }
}

/** How much of an image we read to find its size in its header. */
const PROBE_BYTES = 64 * 1024

/**
 * An image's real width and height, from its first bytes (JPEG, PNG, WebP). Meta's share images
 * often are small previews, and its pages don't say how big, so we look rather than guess.
 */
async function probeSize(url: string, opts: Options): Promise<{ width: number; height: number } | null> {
  try {
    const { response } = await safeFetch(new URL(url), {
      userAgent: USER_AGENT,
      timeoutMs: LOOKUP_TIMEOUT_MS,
      accept: 'image/*',
      allowHost: isThumbnailImageHost,
      fetcher: opts.fetcher,
    })
    if (!response.ok) {
      await response.body?.cancel()
      return null
    }
    return imageSize(await readBytesCapped(response, PROBE_BYTES))
  } catch {
    return null
  }
}

async function readBytesCapped(response: Response, maxBytes: number): Promise<Uint8Array> {
  const reader = response.body?.getReader()
  if (!reader) return new Uint8Array()
  const all = new Uint8Array(maxBytes)
  let size = 0
  while (size < maxBytes) {
    const { done, value } = await reader.read()
    if (done) break
    const part = value.subarray(0, maxBytes - size)
    all.set(part, size)
    size += part.byteLength
  }
  await reader.cancel().catch(() => {})
  return all.subarray(0, size)
}

/** Width and height from a JPEG, PNG or WebP header; null when it can't tell. */
export function imageSize(b: Uint8Array): { width: number; height: number } | null {
  const u16 = (i: number) => (b[i] << 8) | b[i + 1]
  const u16le = (i: number) => b[i] | (b[i + 1] << 8)
  const u24le = (i: number) => b[i] | (b[i + 1] << 8) | (b[i + 2] << 16)
  const u32 = (i: number) => ((b[i] << 24) >>> 0) + ((b[i + 1] << 16) | (b[i + 2] << 8) | b[i + 3])
  const ascii = (from: number, to: number) => String.fromCharCode(...b.subarray(from, to))
  const ok = (width: number, height: number) => (width > 0 && height > 0 && width < 100_000 && height < 100_000 ? { width, height } : null)
  if (b.length >= 24 && b[0] === 0x89 && ascii(1, 4) === 'PNG' && ascii(12, 16) === 'IHDR') return ok(u32(16), u32(20))
  if (b.length >= 30 && ascii(0, 4) === 'RIFF' && ascii(8, 12) === 'WEBP') {
    const kind = ascii(12, 16)
    if (kind === 'VP8X') return ok(u24le(24) + 1, u24le(27) + 1)
    if (kind === 'VP8 ') return ok(u16le(26) & 0x3fff, u16le(28) & 0x3fff)
    if (kind === 'VP8L') {
      const bits = b[21] | (b[22] << 8) | (b[23] << 16) | (b[24] << 24)
      return ok((bits & 0x3fff) + 1, ((bits >> 14) & 0x3fff) + 1)
    }
    return null
  }
  if (b[0] !== 0xff || b[1] !== 0xd8) return null
  // JPEG: walk the segments to the first start-of-frame marker.
  let i = 2
  while (i + 9 < b.length) {
    if (b[i] !== 0xff) return null
    const marker = b[i + 1]
    if (marker === 0xff) {
      i++
      continue
    }
    if (marker >= 0xc0 && marker <= 0xcf && marker !== 0xc4 && marker !== 0xc8 && marker !== 0xcc) return ok(u16(i + 7), u16(i + 5))
    if (marker === 0xd8 || (marker >= 0xd0 && marker <= 0xd7) || marker === 0x01) {
      i += 2
      continue
    }
    i += 2 + u16(i + 2)
  }
  return null
}

/** Meta's share images: the real size, and a label that says plainly when it's only a preview. */
async function metaImage(url: string, opts: Options): Promise<ThumbnailImage> {
  const size = await probeSize(url, opts)
  const short = size ? Math.min(size.width, size.height) : 0
  // The size is shown next to the label; under 480 pixels on the short side it's only a preview.
  return image(url, size?.width ?? null, size?.height ?? null, short >= 480 ? 'Cover image' : 'Preview image')
}

/** A post's caption as a title: at most 140 characters, cut at a word with "…" when longer. */
function caption(text: string | null | undefined): string | null {
  const t = str(text?.replace(/\s+/g, ' '), 1000)
  if (!t || t.length <= 140) return t
  const cut = t.slice(0, 139)
  const at = cut.lastIndexOf(' ')
  return `${(at > 80 ? cut.slice(0, at) : cut).replace(/[\s.,;:!?(\-–—]+$/, '')}…`
}

/** The pages Meta sends visitors to instead of a post it won't show without an account. */
const META_WALL = /^\/(accounts\/login|login|checkpoint|challenge)(\/|\.php|$)/

/**
 * Instagram: a public post's, reel's or video's share image (its page's og:image), read once from
 * the post's fixed address with our own user agent. No account, token or retry: a private,
 * deleted or login-walled post is "not found".
 */
async function instagram(id: string, opts: Options): Promise<Found> {
  const { text, finalUrl } = await getText(
    `https://www.instagram.com/p/${id}/`,
    hosts('www.instagram.com', 'instagram.com'),
    opts,
    USER_AGENT,
    MAX_HTML_BYTES,
  )
  if (META_WALL.test(finalUrl.pathname)) throw new NotFound()
  const url = imageUrl(decodeEntities(metaTag(text, 'og:image')))
  if (!url) throw new NotFound()
  // og:title reads '<name> on Instagram: "<caption>"'.
  const title = decodeEntities(metaTag(text, 'og:title'))
  const m = title?.match(/^(.*?) on Instagram: ["“]?(.*?)["”]?$/s)
  return { id, title: caption(m ? m[2] : title), author: str(m?.[1], 120), images: [await metaImage(url, opts)] }
}

/** Facebook: a public video's or reel's cover (its page's og:image), the same way as Instagram. */
async function facebook(id: string, opts: Options): Promise<Found> {
  const { text, finalUrl } = await getText(
    `https://www.facebook.com/watch/?v=${id}`,
    hosts('www.facebook.com', 'facebook.com'),
    opts,
    USER_AGENT,
    MAX_HTML_BYTES,
  )
  if (META_WALL.test(finalUrl.pathname)) throw new NotFound()
  const url = imageUrl(decodeEntities(metaTag(text, 'og:image')))
  if (!url) throw new NotFound()
  // og:title reads '<views> · <shares> | <caption> | <page>' (sometimes 'By <page>').
  const parts = decodeEntities(metaTag(text, 'og:title'))?.split(' | ') ?? []
  const by = parts.length > 1 ? parts.pop()?.replace(/^By /, '') : null
  if (parts.length > 1 && /\b(views?|reactions?|shares?)\b/i.test(parts[0])) parts.shift()
  return { id, title: caption(parts.join(' | ')), author: str(by, 120), images: [await metaImage(url, opts)] }
}

function resolve(t: ThumbnailTarget, opts: Options): Promise<Found> {
  switch (t.site) {
    case 'youtube':
      return youtube(t.id, opts)
    case 'vimeo':
      return vimeo(t, opts)
    case 'dailymotion':
      return dailymotion(t.id, opts)
    case 'tiktok':
      return tiktok(t, opts)
    case 'pinterest':
      return pinterest(t, opts)
    case 'bluesky':
      return bluesky(t, opts)
    case 'loom':
    case 'streamable':
      return oembedSingle(t.site, t.id, opts)
    case 'x':
      return x(t.id, opts)
    case 'kick':
      return kick(t.id, opts)
    case 'linkedin':
      return linkedin(t, opts)
    case 'instagram':
      return instagram(t.id, opts)
    case 'facebook':
      return facebook(t.id, opts)
  }
}

/** Signed image addresses expire, so those lookups are kept for a shorter time. */
const CACHE_SECONDS: Record<ThumbnailSite, number> = {
  youtube: 6 * 3600,
  vimeo: 6 * 3600,
  dailymotion: 6 * 3600,
  pinterest: 6 * 3600,
  bluesky: 6 * 3600,
  loom: 6 * 3600,
  tiktok: 10 * 60,
  streamable: 30 * 60,
  x: 6 * 3600,
  kick: 6 * 3600,
  linkedin: 6 * 3600,
  instagram: 6 * 3600,
  facebook: 6 * 3600,
}

const cacheKey = (t: ThumbnailTarget) =>
  t.site === 'linkedin'
    ? `linkedin/${t.kind}/${t.id}`
    : t.site === 'bluesky'
      ? `bluesky/${t.actor}/${t.rkey}`
      : `${t.site}/${'short' in t && t.short ? 'short/' : ''}${t.id}`

/** Look a pasted link up. Never throws: problems come back as a status. */
export async function lookupThumbnail(input: string, opts: Options = {}): Promise<ThumbnailResult> {
  const target = detectThumbnailTarget(input)
  if (!target) return { status: 'unsupported' }
  const key = cacheKey(target)
  const cached = await opts.cache?.get(key).catch(() => null)
  if (cached) return cached
  let result: ThumbnailResult
  try {
    const found = await resolve(target, opts)
    result = { status: 'ok', site: target.site, ...found }
  } catch (e) {
    if (!(e instanceof NotFound)) {
      const message =
        e instanceof Error && e.name === 'TimeoutError' ? 'The site took too long to answer.' : 'The site could not be reached.'
      return { status: 'error', site: target.site, message }
    }
    result = { status: 'not_found', site: target.site }
  }
  await opts.cache?.put(key, result, result.status === 'ok' ? CACHE_SECONDS[target.site] : 600).catch(() => {})
  return result
}

const IMAGE_TYPES: Record<string, string> = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
  'image/gif': 'gif',
  'image/avif': 'avif',
}

export class ThumbnailImageError extends Error {
  constructor(
    readonly reason: 'not_allowed' | 'unavailable' | 'too_large' | 'not_image',
    message: string,
  ) {
    super(message)
    this.name = 'ThumbnailImageError'
  }
}

/**
 * Fetch one thumbnail for download. Only https addresses on the sites' image hosts (every redirect
 * hop too), only images, at most 10 MB.
 */
export async function fetchThumbnailImage(
  input: string,
  opts: Pick<Options, 'fetcher'> = {},
): Promise<{ bytes: Uint8Array<ArrayBuffer>; type: string; ext: string }> {
  let url: URL
  try {
    url = new URL(input)
  } catch {
    throw new ThumbnailImageError('not_allowed', 'That is not an image address we can download.')
  }
  if (url.protocol !== 'https:' || !isThumbnailImageHost(url.hostname) || url.username || url.password || url.port)
    throw new ThumbnailImageError('not_allowed', 'That is not an image address we can download.')
  let response: Response
  try {
    ;({ response } = await safeFetch(url, {
      userAgent: USER_AGENT,
      timeoutMs: IMAGE_TIMEOUT_MS,
      accept: 'image/avif,image/webp,image/*;q=0.8',
      allowHost: isThumbnailImageHost,
      fetcher: opts.fetcher,
    }))
  } catch {
    throw new ThumbnailImageError('unavailable', 'The image could not be downloaded. Try again.')
  }
  if (!response.ok) {
    await response.body?.cancel()
    throw new ThumbnailImageError('unavailable', 'The image is no longer available. Look the link up again.')
  }
  const sent = response.headers.get('content-type')?.split(';')[0].trim().toLowerCase() ?? ''
  // Some image CDNs (Loom's S3 bucket) send images as octet-stream: then the bytes decide.
  const sniff = sent === 'application/octet-stream' || sent === 'binary/octet-stream'
  if (!sniff && !IMAGE_TYPES[sent]) {
    await response.body?.cancel()
    throw new ThumbnailImageError('not_image', 'The site did not send an image.')
  }
  if (Number(response.headers.get('content-length')) > MAX_THUMBNAIL_BYTES) {
    await response.body?.cancel()
    throw new ThumbnailImageError('too_large', 'The image is too large to download.')
  }
  const reader = response.body?.getReader()
  const chunks: Uint8Array[] = []
  let size = 0
  while (reader) {
    const { done, value } = await reader.read()
    if (done) break
    size += value.byteLength
    if (size > MAX_THUMBNAIL_BYTES) {
      await reader.cancel()
      throw new ThumbnailImageError('too_large', 'The image is too large to download.')
    }
    chunks.push(value)
  }
  const bytes = new Uint8Array(size)
  let offset = 0
  for (const c of chunks) {
    bytes.set(c, offset)
    offset += c.byteLength
  }
  const type = sniff ? sniffImageType(bytes) : sent
  const ext = type ? IMAGE_TYPES[type] : undefined
  if (!type || !ext) throw new ThumbnailImageError('not_image', 'The site did not send an image.')
  return { bytes, type, ext }
}

/** The image type from a file's first bytes, for the formats we accept; null for anything else. */
function sniffImageType(b: Uint8Array): string | null {
  const ascii = (from: number, to: number) => String.fromCharCode(...b.subarray(from, to))
  if (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return 'image/jpeg'
  if (b[0] === 0x89 && ascii(1, 4) === 'PNG') return 'image/png'
  if (ascii(0, 4) === 'GIF8') return 'image/gif'
  if (ascii(0, 4) === 'RIFF' && ascii(8, 12) === 'WEBP') return 'image/webp'
  if (ascii(4, 8) === 'ftyp' && /^avi[fs]$/.test(ascii(8, 12))) return 'image/avif'
  return null
}
