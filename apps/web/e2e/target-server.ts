/**
 * A tiny HTTP server for Is It Down to check during end-to-end tests, so the app never checks
 * itself (cancelling a self-request's body resets the dev server's shared connection).
 *   /ok        200
 *   /error     503 (the site is "down")
 *   /redirect  302 → /ok
 * and pages for the Link Preview Checker:
 *   /og        complete share tags + a 1200×630 PNG (/og.png)
 *   /bare      a title only, with a relative 100×100 image (/small.png)
 */
import { createServer } from 'node:http'
import { deflateSync } from 'node:zlib'
import { TARGET_PORT } from './env'

const BASE = `http://127.0.0.1:${TARGET_PORT}`

/** A valid solid-colour PNG, so the browser can show it and the server can read its size. */
function png(width: number, height: number): Buffer {
  const crcTable = Array.from({ length: 256 }, (_, n) => {
    let c = n
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1
    return c >>> 0
  })
  const crc = (buf: Buffer) => {
    let c = 0xffffffff
    for (const b of buf) c = crcTable[(c ^ b) & 0xff] ^ (c >>> 8)
    return (c ^ 0xffffffff) >>> 0
  }
  const chunk = (type: string, data: Buffer) => {
    const len = Buffer.alloc(4)
    len.writeUInt32BE(data.length)
    const body = Buffer.concat([Buffer.from(type), data])
    const sum = Buffer.alloc(4)
    sum.writeUInt32BE(crc(body))
    return Buffer.concat([len, body, sum])
  }
  const ihdr = Buffer.alloc(13)
  ihdr.writeUInt32BE(width, 0)
  ihdr.writeUInt32BE(height, 4)
  ihdr.set([8, 2, 0, 0, 0], 8) // 8-bit RGB
  const row = Buffer.concat([Buffer.from([0]), Buffer.alloc(width * 3, Buffer.from([0xf5, 0x9e, 0x0b]))])
  const raw = Buffer.concat(Array.from({ length: height }, () => row))
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk('IHDR', ihdr),
    chunk('IDAT', deflateSync(raw)),
    chunk('IEND', Buffer.alloc(0)),
  ])
}
const OG_PNG = png(1200, 630)
const SMALL_PNG = png(100, 100)

const OG_PAGE = `<!doctype html><html lang="en"><head>
<title>Target Test Page</title>
<meta name="description" content="A page with every share tag.">
<meta property="og:title" content="Target &amp; Friends">
<meta property="og:description" content="Everything a link preview needs.">
<meta property="og:image" content="${BASE}/og.png">
<meta property="og:site_name" content="Target Site">
<meta name="twitter:card" content="summary_large_image">
<link rel="canonical" href="${BASE}/og">
</head><body>ok</body></html>`

const BARE_PAGE = `<!doctype html><html><head><title>Bare Page</title><meta property="og:image" content="/small.png"></head><body></body></html>`

createServer((req, res) => {
  const path = new URL(req.url ?? '/', 'http://x').pathname
  if (path === '/ok') return void res.writeHead(200, { 'content-type': 'text/plain' }).end('ok')
  if (path === '/error') return void res.writeHead(503, { 'content-type': 'text/plain' }).end('maintenance')
  if (path === '/og') return void res.writeHead(200, { 'content-type': 'text/html; charset=utf-8' }).end(OG_PAGE)
  if (path === '/bare') return void res.writeHead(200, { 'content-type': 'text/html' }).end(BARE_PAGE)
  if (path === '/og.png') return void res.writeHead(200, { 'content-type': 'image/png' }).end(OG_PNG)
  if (path === '/small.png') return void res.writeHead(200, { 'content-type': 'image/png' }).end(SMALL_PNG)
  if (path === '/redirect') return void res.writeHead(302, { location: `http://127.0.0.1:${TARGET_PORT}/ok` }).end()
  res.writeHead(404).end('not found')
}).listen(TARGET_PORT, '127.0.0.1', () => console.log(`e2e target server on http://127.0.0.1:${TARGET_PORT}`))
