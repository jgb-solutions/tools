import { afterAll, beforeAll, describe, expect, test } from 'bun:test'
import { probeSite } from './is-it-down'
import { inspectLink } from './link-preview'

// The site passes its own fetcher so a check of its own address never goes over the network
// (a Worker can't fetch its own domain). Each request, redirects and the share image included,
// must go through it. The test-only allow-list skips the DNS-based safety check, so nothing here
// touches the network.
let allowed: string | undefined
beforeAll(() => {
  allowed = process.env.E2E_ALLOWED_HOSTS
  process.env.E2E_ALLOWED_HOSTS = 'tools.jgb.solutions'
})
afterAll(() => {
  if (allowed === undefined) delete process.env.E2E_ALLOWED_HOSTS
  else process.env.E2E_ALLOWED_HOSTS = allowed
})
const PAGE = `<!doctype html><html lang="en"><head><title>QR Code Generator</title>
<meta property="og:title" content="Free QR Code Generator"><meta property="og:image" content="https://tools.jgb.solutions/og/qr.jpg">
</head><body></body></html>`

function fakeFetcher() {
  const seen: string[] = []
  const fetcher = async (request: Request) => {
    seen.push(request.url)
    const url = new URL(request.url)
    if (url.pathname === '/old') return new Response(null, { status: 301, headers: { location: '/qr' } })
    if (url.pathname === '/og/qr.jpg')
      return new Response(new Uint8Array([0xff, 0xd8, 0xff]), { headers: { 'content-type': 'image/jpeg' } })
    return new Response(PAGE, { headers: { 'content-type': 'text/html; charset=utf-8' } })
  }
  return { fetcher, seen }
}

describe('a custom fetcher', () => {
  test('Link Preview fetches the page, its redirect and its share image through it', async () => {
    const { fetcher, seen } = fakeFetcher()
    const result = await inspectLink('https://tools.jgb.solutions/old', { fetcher })
    expect(result.status).toBe('ok')
    if (result.status !== 'ok') return
    expect(result.finalUrl).toBe('https://tools.jgb.solutions/qr')
    expect(result.meta.og.title).toBe('Free QR Code Generator')
    expect(result.image?.ok).toBe(true)
    expect(seen).toEqual(['https://tools.jgb.solutions/old', 'https://tools.jgb.solutions/qr', 'https://tools.jgb.solutions/og/qr.jpg'])
  })

  test('Is It Down asks it too', async () => {
    const { fetcher, seen } = fakeFetcher()
    const probe = await probeSite('tools.jgb.solutions', { fetcher })
    expect(probe.result.status).toBe('up')
    expect(seen).toEqual(['https://tools.jgb.solutions/'])
  })
})
