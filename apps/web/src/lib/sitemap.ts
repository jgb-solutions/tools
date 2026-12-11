import { SITE_LOCALES, siteAlternates } from '@jgb/core/site-locales'
import type { ToolPath } from '@jgb/core/tools'
import { localUrl, SITE } from '@/site'
import { THUMBNAIL_PAGE_LIST } from './thumbnail-pages'
import { isTranslated } from './translated-pages'
import { TOOLS } from '@/tools'

/**
 * The date each page's content last changed (YYYY-MM-DD), for sitemap.xml's lastmod. Search
 * engines use it to decide what to recrawl: bump a page's date when its text or features change.
 * Tools are keyed by path, so a new tool doesn't typecheck until it has a date.
 */
const TOOL_LASTMOD: Record<ToolPath, string> = {
  '/text': '2026-12-03',
  '/is-it-down': '2026-12-03',
  '/qr': '2026-12-04',
  '/thumbnail': '2026-12-08',
  '/password-generator': '2026-12-03',
  '/my-ip': '2026-12-03',
  '/image-compressor': '2026-12-03',
  '/link-preview': '2026-12-03',
  '/word-counter': '2026-12-04',
  '/proofreader': '2026-12-06',
}

export const SITEMAP_PAGES: { path: string; lastmod: string }[] = [
  { path: '/', lastmod: '2026-10-19' },
  ...TOOLS.map((t) => ({ path: t.path, lastmod: TOOL_LASTMOD[t.path] })),
  ...THUMBNAIL_PAGE_LIST.map((p) => ({ path: `/thumbnail/${p.slug}`, lastmod: '2026-12-08' })),
  { path: '/guides', lastmod: '2026-11-01' },
  { path: '/privacy', lastmod: '2026-12-08' },
  { path: '/terms', lastmod: '2026-12-08' },
  { path: '/contact', lastmod: '2026-10-03' },
]

/**
 * One <url> per page and language. A translated page (lib/translated-pages.ts) is listed in all three
 * languages, each with the others as xhtml:link alternates (and x-default, the English page), as
 * Google asks for multilingual sitemaps; a page that is English only is listed once.
 */
export function sitemapXml(pages = SITEMAP_PAGES): string {
  const urls = pages
    .flatMap(({ path, lastmod }) => {
      if (!isTranslated(path)) return [`  <url><loc>${localUrl(path, 'en')}</loc><lastmod>${lastmod}</lastmod></url>`]
      const links = siteAlternates(path, SITE.url)
        .map(({ hreflang, href }) => `<xhtml:link rel="alternate" hreflang="${hreflang}" href="${href}"/>`)
        .join('')
      return SITE_LOCALES.map((locale) => `  <url><loc>${localUrl(path, locale)}</loc><lastmod>${lastmod}</lastmod>${links}</url>`)
    })
    .join('\n')
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n${urls}\n</urlset>\n`
}
