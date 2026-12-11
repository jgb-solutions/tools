/**
 * Security headers for production builds (the Worker and the E2E build). Not used by `vite dev`,
 * whose live reload needs looser rules. The Worker entry (src/server.ts) adds them to every
 * response; the Content-Security-Policy carries a fresh nonce for every page.
 *
 * When a feature needs another origin, check the matching directive below and say why it's there.
 */

/**
 * A strict, nonce-based policy: the only kind Google supports for AdSense
 * (https://support.google.com/adsense/answer/16283098). Only scripts carrying this page's nonce
 * run; with 'strict-dynamic', scripts they load (our code-split chunks, Cloudflare Web Analytics,
 * AdSense) are trusted too. Modern browsers then ignore 'unsafe-inline', https: and http:, which
 * are only fallbacks for old browsers without nonce support.
 */
function directives(nonce: string): Record<string, string[]> {
  return {
    'default-src': ["'self'"],
    // 'unsafe-eval' is part of Google's required AdSense policy. It also lets the QR reader's
    // decoder (zxing-wasm) and the proofreader's checker (harper.js, in a Web Worker), both
    // self-hosted in /assets, compile their WebAssembly: under CSP Level 3, 'unsafe-eval' covers
    // WebAssembly too. If it's ever removed, /qr and /proofreader need 'wasm-unsafe-eval' instead,
    // on those pages only (2026-12-04).
    'script-src': [`'nonce-${nonce}'`, "'strict-dynamic'", "'unsafe-inline'", "'unsafe-eval'", 'https:', 'http:'],
    // Inline style attributes (gradients, animation delays) are part of the design; ads and
    // Google's consent message add their own styles.
    'style-src': ["'self'", "'unsafe-inline'", 'https:'],
    // Link Preview shows the share images a checked page declares, from any site and sometimes over
    // plain http (images only; browsers upgrade them to https where they can). Ads and YouTube
    // thumbnails are images from other sites; downloads and previews use blob: and data: URLs.
    'img-src': ["'self'", 'data:', 'blob:', 'https:', 'http:'],
    // Google's consent message uses Google Fonts.
    'font-src': ["'self'", 'data:', 'https:'],
    // AdSense and its consent message call many Google domains, which Google doesn't list because
    // they change. Also: Thumbnail (YouTube oEmbed and the download) and Cloudflare Web Analytics.
    'connect-src': ["'self'", 'https:'],
    'media-src': ["'self'", 'blob:'],
    'worker-src': ["'self'", 'blob:'],
    'manifest-src': ["'self'"],
    // Ads and Google's consent message are shown in frames from Google domains.
    'frame-src': ['https:'],
    // No other site may show ours in a frame (clickjacking, e.g. on the admin login).
    'frame-ancestors': ["'none'"],
    'form-action': ["'self'"],
    'base-uri': ["'self'"],
    'object-src': ["'none'"],
    'upgrade-insecure-requests': [],
  }
}

export function contentSecurityPolicy(nonce: string): string {
  return Object.entries(directives(nonce))
    .map(([directive, sources]) => [directive, ...sources].join(' '))
    .join('; ')
}

/** A random, single-use nonce for one page (128 bits, base64). */
export function createNonce(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(16))
  return btoa(String.fromCharCode(...bytes))
}

/**
 * Features the site never uses are switched off. The camera is allowed only on the QR page
 * (`cameraPage`), for its "Scan" tab, and only for our own origin (2026-12-04). The policy belongs to
 * the page that was loaded first, so the QR page reloads itself before using the camera when the
 * visitor arrived from another page (src/components/qr/QrScan.tsx).
 */
export function permissionsPolicy(camera: boolean): string {
  return `camera=(${camera ? 'self' : ''}), microphone=(), geolocation=(), payment=(), usb=()`
}

/** The only page whose Permissions-Policy allows the camera. */
export const isCameraPage = (pathname: string) => pathname === '/qr' || pathname === '/qr/'

export const securityHeaders: Record<string, string> = {
  // Older browsers' version of frame-ancestors 'none'.
  'X-Frame-Options': 'DENY',
  // Browsers must not guess content types.
  'X-Content-Type-Options': 'nosniff',
  // Other sites see only our domain, never the page or the query (which can hold what was typed).
  'Referrer-Policy': 'strict-origin-when-cross-origin',
  // The Topics API (browsing-topics) stays available because visitors who consent get
  // personalised ads.
  'Permissions-Policy': permissionsPolicy(false),
  'Cross-Origin-Opener-Policy': 'same-origin',
  // HTTPS only, for a year, here and on any subdomain of tools.jgb.solutions (there are none;
  // includeSubDomains doesn't reach the other jgb.solutions sites).
  'Strict-Transport-Security': 'max-age=31536000; includeSubDomains',
}
