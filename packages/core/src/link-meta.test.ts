import { describe, expect, it } from 'bun:test'
import { decodeEntities, parseAttributes, parsePageMeta, previewIssues, resolveUrl, sniffImageSize, type ImageInfo } from './link-meta'

const PAGE = `<!doctype html>
<html lang="en-US"><head>
  <meta charset="utf-8">
  <title> Rock &amp; Roll
    News </title>
  <meta name="description" content="Daily &quot;news&quot; &#8212; fresh">
  <meta property="og:title" content='Rock &amp; Roll'>
  <meta content="https://cdn.example.com/og.png" property="og:image" />
  <meta property="og:image:alt" content="A guitar">
  <meta name="twitter:card" content="summary_large_image">
  <!-- <meta property="og:description" content="commented out"> -->
  <link rel="canonical" href="/news">
  <link rel="shortcut icon" href="/icons/fav.png">
</head><body><meta property="og:title" content="in body, ignored"></body></html>`

describe('parsePageMeta', () => {
  const meta = parsePageMeta(PAGE, 'https://example.com/news?ref=x')

  it('reads title, description and language', () => {
    expect(meta.title).toBe('Rock & Roll News')
    expect(meta.description).toBe('Daily "news" — fresh')
    expect(meta.lang).toBe('en-US')
  })

  it('reads Open Graph and Twitter tags from the head only', () => {
    expect(meta.og.title).toBe('Rock & Roll')
    expect(meta.og.description).toBeNull()
    expect(meta.og.image).toBe('https://cdn.example.com/og.png')
    expect(meta.og.imageAlt).toBe('A guitar')
    expect(meta.twitter.card).toBe('summary_large_image')
    expect(meta.tags.map((t) => t.key)).toEqual(['og:title', 'og:image', 'og:image:alt', 'twitter:card'])
  })

  it('resolves links against the page', () => {
    expect(meta.canonical).toBe('https://example.com/news')
    expect(meta.favicon).toBe('https://example.com/icons/fav.png')
  })

  it('honours <base href> and falls back to /favicon.ico', () => {
    const m = parsePageMeta(
      '<head><base href="https://static.example.org/a/"><meta property="og:image" content="img.jpg"></head>',
      'https://example.com/',
    )
    expect(m.og.image).toBe('https://static.example.org/a/img.jpg')
    expect(m.rawImage).toBe('img.jpg')
    expect(m.favicon).toBe('https://static.example.org/favicon.ico')
  })
})

describe('helpers', () => {
  it('decodes entities', () => {
    expect(decodeEntities('a &lt;b&gt; &#x41;&#66; &unknown; &#0;')).toBe('a <b> AB &unknown; &#0;')
  })

  it('parses attributes with any quoting', () => {
    expect(parseAttributes(`<meta name=viewport content='width=device-width' data-x="1">`)).toEqual({
      name: 'viewport',
      content: 'width=device-width',
      'data-x': '1',
    })
  })

  it('only resolves web URLs', () => {
    expect(resolveUrl('javascript:alert(1)', 'https://a.com')).toBeNull()
    expect(resolveUrl('//cdn.a.com/x.png', 'https://a.com')).toBe('https://cdn.a.com/x.png')
  })
})

describe('sniffImageSize', () => {
  const bytes = (...parts: (number[] | string)[]) =>
    Uint8Array.from(parts.flatMap((p) => (typeof p === 'string' ? [...p].map((c) => c.charCodeAt(0)) : p)))

  it('reads PNG', () => {
    const png = bytes([0x89], 'PNG', [0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 13], 'IHDR', [0, 0, 4, 0xb0, 0, 0, 2, 0x76])
    expect(sniffImageSize(png)).toEqual({ type: 'png', width: 1200, height: 630 })
  })

  it('reads GIF', () => {
    expect(sniffImageSize(bytes('GIF89a', [0x58, 0x02, 0x90, 0x01]))).toEqual({ type: 'gif', width: 600, height: 400 })
  })

  it('reads JPEG past APP segments', () => {
    const jpeg = bytes([0xff, 0xd8], [0xff, 0xe0, 0, 4, 0, 0], [0xff, 0xc0, 0, 17, 8, 0x02, 0x76, 0x04, 0xb0, 3, 0, 0, 0, 0, 0, 0])
    expect(sniffImageSize(jpeg)).toEqual({ type: 'jpeg', width: 1200, height: 630 })
  })

  it('reads WebP (VP8X)', () => {
    const webp = bytes('RIFF', [0, 0, 0, 0], 'WEBP', 'VP8X', [10, 0, 0, 0, 0, 0, 0, 0], [0xaf, 0x04, 0x00, 0x75, 0x02, 0x00])
    expect(sniffImageSize(webp)).toEqual({ type: 'webp', width: 1200, height: 630 })
  })

  it('returns null for anything else', () => {
    expect(sniffImageSize(bytes('<svg xmlns="http://www.w3.org/2000/svg"></svg>'))).toBeNull()
  })
})

describe('previewIssues', () => {
  const good: ImageInfo = { url: 'https://x/og.png', ok: true, width: 1200, height: 630, bytes: 80_000, type: 'image/png', error: null }

  it('passes a complete page', () => {
    const meta = parsePageMeta(
      `<head><title>T</title><meta property="og:title" content="T"><meta property="og:description" content="D"><meta property="og:image" content="https://x/og.png"><meta name="twitter:card" content="summary_large_image"><link rel="canonical" href="https://x/"></head>`,
      'https://x/',
    )
    expect(previewIssues(meta, good)).toEqual([])
  })

  it('flags missing tags and bad images, errors first', () => {
    const meta = parsePageMeta('<head><title>Only a title</title><meta property="og:image" content="/small.png"></head>', 'https://x/')
    const issues = previewIssues(meta, { ...good, width: 100, height: 100 })
    expect(issues[0].level).toBe('error')
    const text = issues.map((i) => `${i.level}: ${i.message}`)
    expect(text[0]).toMatch(/^error: .*under 200×200/)
    expect(text).toContainEqual(expect.stringMatching(/^warn: og:image is a relative URL/))
    expect(text).toContainEqual(expect.stringMatching(/^warn: No og:title/))
    expect(text).not.toContainEqual(expect.stringMatching(/cropped/))
  })
})
