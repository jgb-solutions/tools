import { parsePageMeta, previewIssues, sniffImageSize, type ImageInfo } from '../link-meta'
import type { LinkPreviewResult, Verdict } from '../api'
import { describeFetchError } from './fetch-errors'
import { readTextCapped, safeFetch, TooManyRedirectsError, type Fetcher } from './safe-fetch'
import { SITE_URL } from './site-url'
import { BlockedHostError, normalizeUrl } from './url-safety'

/**
 * Link Preview's fetch of a page and its share image: the only part that reaches the outside site,
 * with the private-address, redirect, size and time limits. The recent list stays in the site
 * (apps/web/src/server/link-preview.server.ts).
 */

const PAGE_TIMEOUT_MS = 10_000
const IMAGE_TIMEOUT_MS = 8_000
const MAX_HTML_BYTES = 1024 * 1024
const MAX_IMAGE_BYTES = 10 * 1024 * 1024
// Many sites only serve share tags to crawlers they recognise; identify as one, honestly.
const USER_AGENT = `Mozilla/5.0 (compatible; JGBToolsLinkPreview/1.0; +${SITE_URL}/link-preview) facebookexternalhit/1.1 Twitterbot/1.0`

const errorMessage = (e: unknown, timeoutMs: number) =>
  e instanceof BlockedHostError || e instanceof TooManyRedirectsError ? e.message : describeFetchError(e, timeoutMs)

async function checkImage(url: string, fetcher: Fetcher | undefined): Promise<ImageInfo> {
  const info: ImageInfo = { url, ok: false, width: null, height: null, bytes: null, type: null, error: null }
  try {
    const { response } = await safeFetch(new URL(url), { userAgent: USER_AGENT, timeoutMs: IMAGE_TIMEOUT_MS, accept: 'image/*', fetcher })
    info.type = response.headers.get('content-type')?.split(';')[0].trim().toLowerCase() || null
    if (!response.ok) {
      await response.body?.cancel()
      return { ...info, error: `the server answered HTTP ${response.status}.` }
    }
    // Stream it to learn the real size (capped), keeping the first bytes for the dimensions.
    const reader = response.body?.getReader()
    const head: Uint8Array[] = []
    let headSize = 0
    let total = 0
    while (reader) {
      const { done, value } = await reader.read()
      if (done) break
      total += value.byteLength
      if (headSize < 256 * 1024) {
        head.push(value)
        headSize += value.byteLength
      }
      if (total > MAX_IMAGE_BYTES) {
        await reader.cancel()
        break
      }
    }
    const declared = Number(response.headers.get('content-length'))
    info.bytes = total > MAX_IMAGE_BYTES && declared > total ? declared : total
    const bytes = new Uint8Array(headSize)
    let o = 0
    for (const c of head) {
      bytes.set(c, o)
      o += c.byteLength
    }
    const size = sniffImageSize(bytes)
    if (!size && info.type && !info.type.startsWith('image/')) return { ...info, error: `it isn't an image (${info.type}).` }
    return { ...info, ok: true, width: size?.width ?? null, height: size?.height ?? null }
  } catch (e) {
    return { ...info, error: errorMessage(e, IMAGE_TIMEOUT_MS) }
  }
}

export async function inspectLink(input: string, { fetcher }: { fetcher?: Fetcher } = {}): Promise<LinkPreviewResult> {
  let url: URL
  try {
    url = normalizeUrl(input)
  } catch (e) {
    return { status: 'error', url: input, error: (e as Error).message }
  }
  const requested = url.toString()
  const start = performance.now()
  try {
    const { response, url: finalUrl } = await safeFetch(url, {
      userAgent: USER_AGENT,
      timeoutMs: PAGE_TIMEOUT_MS,
      accept: 'text/html,application/xhtml+xml;q=0.9,*/*;q=0.5',
      fetcher,
    })
    const responseMs = Math.round(performance.now() - start)
    const type = response.headers.get('content-type') ?? ''
    if (type && !/html|xml/i.test(type)) {
      await response.body?.cancel()
      return { status: 'error', url: requested, error: `That link is not a web page (${type.split(';')[0]}).` }
    }
    const html = await readTextCapped(response, MAX_HTML_BYTES)
    const meta = parsePageMeta(html, finalUrl.toString())
    const image = meta.og.image ? await checkImage(meta.og.image, fetcher) : null
    const issues = previewIssues(meta, image)
    if (response.status >= 400)
      issues.unshift({ level: 'error', message: `The page answered HTTP ${response.status}; crawlers may not show a preview at all.` })
    const verdict: Verdict = issues.some((i) => i.level === 'error') ? 'error' : issues.some((i) => i.level === 'warn') ? 'warnings' : 'ok'
    return {
      status: 'ok',
      url: requested,
      finalUrl: finalUrl.toString(),
      httpStatus: response.status,
      responseMs,
      meta,
      image,
      issues,
      verdict,
    }
  } catch (e) {
    return { status: 'error', url: requested, error: errorMessage(e, PAGE_TIMEOUT_MS) }
  }
}
