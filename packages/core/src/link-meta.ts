/**
 * Link preview metadata: a small, dependency-free HTML <head> scanner (title, meta, link tags),
 * image-size sniffing, and the checks the Link Preview Checker reports. Pure functions — used by
 * the server, unit-tested directly.
 */

export type PageMeta = {
  title: string | null
  description: string | null
  canonical: string | null
  favicon: string | null
  lang: string | null
  themeColor: string | null
  og: {
    title: string | null
    description: string | null
    image: string | null
    imageAlt: string | null
    type: string | null
    url: string | null
    siteName: string | null
  }
  twitter: { card: string | null; title: string | null; description: string | null; image: string | null; site: string | null }
  /** og:image as written in the page, before resolving (to flag relative URLs). */
  rawImage: string | null
  /** Every og:* / twitter:* tag, in page order, for the raw view. */
  tags: { key: string; value: string }[]
}

const ENTITIES: Record<string, string> = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', '#39': "'" }

export function decodeEntities(s: string): string {
  return s.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+\d*);/gi, (m, e: string) => {
    if (e[0] === '#') {
      const code = e[1] === 'x' || e[1] === 'X' ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10)
      return Number.isFinite(code) && code > 0 && code <= 0x10ffff ? String.fromCodePoint(code) : m
    }
    return ENTITIES[e.toLowerCase()] ?? m
  })
}

/** Attributes of a single tag's source, lowercased names: `<meta property="og:title" content="x">`. */
export function parseAttributes(tag: string): Record<string, string> {
  const attrs: Record<string, string> = {}
  const re = /([^\s=/>"']+)\s*(?:=\s*(?:"([^"]*)"|'([^']*)'|([^\s>"']+)))?/g
  // Skip the tag name.
  const body = tag.replace(/^<\s*[a-z0-9-]+/i, '')
  for (let m = re.exec(body); m; m = re.exec(body)) {
    const name = m[1].toLowerCase()
    if (!(name in attrs)) attrs[name] = decodeEntities(m[2] ?? m[3] ?? m[4] ?? '')
  }
  return attrs
}

const clean = (s: string | null | undefined) => {
  const t = s?.replace(/\s+/g, ' ').trim()
  return t ? t : null
}

/** Resolve a URL found in the page against the page's base; null if invalid or not http(s)/data. */
export function resolveUrl(value: string | null, base: string): string | null {
  if (!value) return null
  try {
    const u = new URL(value.trim(), base)
    return u.protocol === 'http:' || u.protocol === 'https:' ? u.toString() : null
  } catch {
    return null
  }
}

export function parsePageMeta(html: string, pageUrl: string): PageMeta {
  // Only the head matters; cut at </head> (or the first <body>) to avoid matching tags in content.
  const end = html.search(/<\/head\s*>|<body[\s>]/i)
  const head = (end >= 0 ? html.slice(0, end) : html).replace(/<!--[\s\S]*?-->/g, '')

  const title = clean(decodeEntities(head.match(/<title[^>]*>([\s\S]*?)<\/title\s*>/i)?.[1] ?? ''))
  const lang = clean(parseAttributes(html.match(/<html\b[^>]*>/i)?.[0] ?? '').lang)

  const metas = new Map<string, string>()
  const tags: PageMeta['tags'] = []
  for (const tag of head.match(/<meta\b[^>]*>/gi) ?? []) {
    const a = parseAttributes(tag)
    const key = (a.property ?? a.name ?? '').toLowerCase().trim()
    const value = clean(a.content)
    if (!key || value === null) continue
    if (!metas.has(key)) metas.set(key, value)
    if (key.startsWith('og:') || key.startsWith('twitter:')) tags.push({ key, value })
  }

  let base = pageUrl
  const links: Record<string, string> = {}
  const baseHref = parseAttributes(head.match(/<base\b[^>]*>/i)?.[0] ?? '').href
  if (baseHref) base = resolveUrl(baseHref, pageUrl) ?? pageUrl
  for (const tag of head.match(/<link\b[^>]*>/gi) ?? []) {
    const a = parseAttributes(tag)
    for (const rel of (a.rel ?? '').toLowerCase().split(/\s+/)) {
      if (rel && a.href && !(rel in links)) links[rel] = a.href
    }
  }

  const m = (k: string) => metas.get(k) ?? null
  const url = (k: string) => resolveUrl(m(k), base)
  const rawImage = m('og:image') ?? m('og:image:url') ?? m('og:image:secure_url')

  return {
    title,
    description: m('description'),
    canonical: resolveUrl(links.canonical ?? null, base),
    favicon: resolveUrl(links.icon ?? links['apple-touch-icon'] ?? null, base) ?? resolveUrl('/favicon.ico', base),
    lang,
    themeColor: m('theme-color'),
    og: {
      title: m('og:title'),
      description: m('og:description'),
      image: resolveUrl(rawImage, base),
      imageAlt: m('og:image:alt'),
      type: m('og:type'),
      url: url('og:url'),
      siteName: m('og:site_name'),
    },
    twitter: {
      card: m('twitter:card'),
      title: m('twitter:title'),
      description: m('twitter:description'),
      image: url('twitter:image') ?? url('twitter:image:src'),
      site: m('twitter:site'),
    },
    rawImage,
    tags,
  }
}

/** Width/height from the first bytes of a PNG, GIF, JPEG or WebP file. */
export function sniffImageSize(b: Uint8Array): { type: 'png' | 'gif' | 'jpeg' | 'webp'; width: number; height: number } | null {
  const u16be = (i: number) => (b[i] << 8) | b[i + 1]
  const u16le = (i: number) => b[i] | (b[i + 1] << 8)
  const u32be = (i: number) => ((b[i] << 24) | (b[i + 1] << 16) | (b[i + 2] << 8) | b[i + 3]) >>> 0
  const ascii = (i: number, n: number) => String.fromCharCode(...b.subarray(i, i + n))

  if (b.length >= 24 && b[0] === 0x89 && ascii(1, 3) === 'PNG') return { type: 'png', width: u32be(16), height: u32be(20) }
  if (b.length >= 10 && ascii(0, 3) === 'GIF') return { type: 'gif', width: u16le(6), height: u16le(8) }
  if (b.length >= 30 && ascii(0, 4) === 'RIFF' && ascii(8, 4) === 'WEBP') {
    const chunk = ascii(12, 4)
    if (chunk === 'VP8X')
      return { type: 'webp', width: 1 + (b[24] | (b[25] << 8) | (b[26] << 16)), height: 1 + (b[27] | (b[28] << 8) | (b[29] << 16)) }
    if (chunk === 'VP8 ') return { type: 'webp', width: u16le(26) & 0x3fff, height: u16le(28) & 0x3fff }
    if (chunk === 'VP8L') {
      const bits = b[21] | (b[22] << 8) | (b[23] << 16) | (b[24] << 24)
      return { type: 'webp', width: (bits & 0x3fff) + 1, height: ((bits >> 14) & 0x3fff) + 1 }
    }
    return null
  }
  if (b.length >= 4 && b[0] === 0xff && b[1] === 0xd8) {
    let i = 2
    while (i + 9 < b.length) {
      if (b[i] !== 0xff) return null
      const marker = b[i + 1]
      if (marker === 0xff) {
        i++
        continue
      }
      const len = u16be(i + 2)
      // SOF0–SOF15, excluding DHT (C4), JPG (C8) and DAC (CC).
      if (marker >= 0xc0 && marker <= 0xcf && marker !== 0xc4 && marker !== 0xc8 && marker !== 0xcc) {
        return { type: 'jpeg', width: u16be(i + 7), height: u16be(i + 5) }
      }
      i += 2 + len
    }
  }
  return null
}

export type ImageInfo = {
  url: string
  ok: boolean
  width: number | null
  height: number | null
  bytes: number | null
  type: string | null
  error: string | null
}
export type Issue = { level: 'error' | 'warn' | 'info'; message: string }

/** What would stop the link from previewing well, most serious first. */
export function previewIssues(meta: PageMeta, image: ImageInfo | null): Issue[] {
  const issues: Issue[] = []
  const add = (level: Issue['level'], message: string) => issues.push({ level, message })

  if (!meta.og.title && !meta.title) add('error', 'No title: add <title> and an og:title tag.')
  else if (!meta.og.title) add('warn', 'No og:title — apps will fall back to the page <title>.')
  if (!meta.og.description && !meta.description) add('warn', 'No description: add og:description and a meta description.')
  else if (!meta.og.description) add('info', 'No og:description — some apps use the meta description, others show none.')

  if (!meta.og.image) add('error', 'No og:image — the link will be shared without a picture.')
  else if (meta.rawImage && !/^https?:\/\//i.test(meta.rawImage))
    add('warn', 'og:image is a relative URL. Use a full https:// URL; Facebook and others require it.')
  if (image && !image.ok) add('error', `The og:image couldn't be loaded: ${image.error ?? 'unknown error'}`)
  if (image?.ok) {
    if (image.width && image.height) {
      if (image.width < 200 || image.height < 200)
        add('error', `The image is ${image.width}×${image.height}; Facebook ignores images under 200×200.`)
      else {
        if (image.width < 1200 || image.height < 600)
          add('info', `The image is ${image.width}×${image.height}. 1200×630 looks sharpest on every platform.`)
        const ratio = image.width / image.height
        if (ratio < 1.5 || ratio > 2.1)
          add('info', 'Large previews are cropped to about 1.91:1 (like 1200×630); this image will be cropped.')
      }
    }
    if (image.bytes && image.bytes > 5 * 1024 * 1024) add('warn', 'The image is over 5 MB; X and others may skip it.')
    else if (image.bytes && image.bytes > 600 * 1024)
      add('info', 'The image is over 600 KB; WhatsApp may show a small thumbnail or none. Aim for under 300 KB.')
    if (image.type && !/^image\/(png|jpe?g|gif|webp)$/.test(image.type))
      add('warn', `The image type is ${image.type}; use JPEG or PNG for the widest support.`)
  }

  if (!meta.twitter.card) add('info', 'No twitter:card — X shows a small card. Add twitter:card = summary_large_image for a big image.')
  if (!meta.canonical) add('info', 'No canonical URL (<link rel="canonical">).')
  const title = meta.og.title ?? meta.title
  if (title && title.length > 70) add('info', `The title is ${title.length} characters; it will be cut off after about 60–70.`)
  const description = meta.og.description ?? meta.description
  if (description && description.length > 200)
    add('info', `The description is ${description.length} characters; most apps show about 150–200.`)

  const order = { error: 0, warn: 1, info: 2 }
  return issues.sort((a, b) => order[a.level] - order[b.level])
}
