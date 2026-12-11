import handler, { createServerEntry } from '@tanstack/react-start/server-entry'
import { contentSecurityPolicy, createNonce, isCameraPage, permissionsPolicy, securityHeaders } from '../security-headers'
import { adminAccess } from './server/admin-access'
import { movedTo } from './server/redirects'
import { REQUEST_INFO_HEADERS, requestInfoHeaders } from './server/request-info'

/**
 * The Worker. Every page is prerendered HTML in static assets (vite.config.ts); everything else
 * (server functions, /api/rpc, the admin, the sitemap) is the TanStack Start handler.
 *
 * - Request info: the visitor's IP and approximate location come from Cloudflare
 *   (`cf-connecting-ip`, `request.cf`) and are passed on as our own headers (src/server/request-info.ts),
 *   after removing any a client sent itself, so services never read Cloudflare objects.
 * - Pages: a fresh CSP nonce on every page (the strict nonce policy Google requires for AdSense),
 *   written into each script tag on the way out, and `no-cache` so a browser never reuses one.
 * - The admin: Cloudflare Access's token checked on every /admin page (src/server/admin-access.ts).
 * - Security headers on every response (production builds; the dev server's live reload needs
 *   looser rules).
 */
const entry = createServerEntry({
  async fetch(request: Request) {
    return handler.fetch(request)
  },
})

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const headers = new Headers(request.headers)
    for (const name of REQUEST_INFO_HEADERS) headers.delete(name)
    for (const [name, value] of Object.entries(requestInfoHeaders(request))) headers.set(name, value)
    let req = new Request(request, { headers })

    // Kreyòl was removed (2026-12-07): /ht and /ht/* are a 404, never a redirect. The usual address
    // cleanup (/guides/ → /guides, /guides//x → /guides/x) is a same-site 307, so for these addresses
    // the extra slashes are dropped here instead, and the 404 page is served at the address asked for.
    const asked = new URL(req.url)
    if (/^\/ht(\/|$)/.test(asked.pathname)) {
      const clean = asked.pathname.replace(/\/{2,}/g, '/').replace(/\/+$/, '')
      if (clean !== asked.pathname) {
        asked.pathname = clean
        req = new Request(asked, req)
      }
    }

    // Pages that moved: a permanent redirect, query string kept (src/server/redirects.ts).
    const moved = movedTo(asked)
    if (moved) return secure(Response.redirect(moved, 301))

    // The admin: Cloudflare Access's token is checked here too, before anything renders
    // (src/server/admin-access.ts), so no address that skips Access (workers.dev, previews) opens it.
    const { pathname } = new URL(req.url)
    if (pathname === '/admin' || pathname.startsWith('/admin/')) {
      if (!(await adminAccess(headers)).ok)
        return secure(new Response('Access denied.', { status: 403, headers: { 'content-type': 'text/plain; charset=utf-8' } }))
    }

    // The prerendered page, unless the address has a query string (?url=, ?v=…): the page then reads
    // it while rendering, so it's rendered for this request instead.
    let response: Response | undefined
    if ((req.method === 'GET' || req.method === 'HEAD') && !new URL(req.url).search) {
      const page = await env.ASSETS.fetch(req)
      if (page.status !== 404) response = page
    }
    response ??= await entry.fetch(req)
    return import.meta.env.PROD ? secure(response, pathname) : response
  },

  /** The daily cron (wrangler.jsonc `triggers`): the app's push notes. Loaded only when it runs. */
  async scheduled(_controller, _env, ctx) {
    ctx.waitUntil(
      (async () => {
        const [{ getDb }, { expoPush, runPushRound }] = await Promise.all([import('./db'), import('./server/push-round.server')])
        const result = await runPushRound(await getDb(), expoPush(process.env.EXPO_ACCESS_TOKEN))
        console.log('[push] round', result)
      })(),
    )
  },
} satisfies ExportedHandler<Env>

function secure(response: Response, pathname = ''): Response {
  const isPage = response.headers.get('content-type')?.startsWith('text/html')
  const nonce = isPage ? createNonce() : null
  const body = nonce
    ? new HTMLRewriter()
        .on('script, link[rel="modulepreload"], [nonce]', {
          element: (el) => void el.setAttribute('nonce', nonce),
        })
        // Start's browser code reads it for scripts and styles it adds later.
        .on('meta[property="csp-nonce"]', { element: (el) => void el.setAttribute('content', nonce) })
        .transform(response)
    : response
  const secured = new Response(body.body, response)
  for (const [name, value] of Object.entries(securityHeaders)) {
    if (!secured.headers.has(name)) secured.headers.set(name, value)
  }
  if (nonce) {
    // The QR page's Scan tab may use the camera (security-headers.ts).
    if (isCameraPage(pathname)) secured.headers.set('Permissions-Policy', permissionsPolicy(true))
    secured.headers.set('Content-Security-Policy', contentSecurityPolicy(nonce))
    secured.headers.set('Cache-Control', 'no-cache')
    secured.headers.delete('ETag')
  } else if (!secured.headers.has('Content-Security-Policy')) {
    // Not a page (API answers, the sitemap): nothing in it may run or be framed.
    secured.headers.set('Content-Security-Policy', "default-src 'none'; frame-ancestors 'none'")
  }
  return secured
}
