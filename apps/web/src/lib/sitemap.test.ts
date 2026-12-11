import { describe, expect, it } from 'bun:test'
import { TOOLS } from '@/tools'
import { SITEMAP_PAGES, sitemapXml } from './sitemap'

describe('sitemap', () => {
  it('lists every tool once, with a real date that is not in the future', () => {
    const paths = SITEMAP_PAGES.map((p) => p.path)
    expect(new Set(paths).size).toBe(paths.length)
    for (const tool of TOOLS) expect(paths).toContain(tool.path)
    for (const { path, lastmod } of SITEMAP_PAGES) {
      expect(lastmod, path).toMatch(/^\d{4}-\d{2}-\d{2}$/)
      expect(new Date(`${lastmod}T00:00:00Z`).getTime(), path).toBeLessThanOrEqual(Date.now())
    }
  })

  it('writes absolute URLs with their lastmod', () => {
    expect(sitemapXml([{ path: '/qr', lastmod: '2026-11-01' }])).toContain(
      '<url><loc>https://tools.jgb.solutions/qr</loc><lastmod>2026-11-01</lastmod></url>',
    )
  })

  it('lists a translated page in every language, each with all the alternates', () => {
    const xml = sitemapXml([{ path: '/guides', lastmod: '2026-12-06' }])
    for (const loc of ['/guides', '/fr/guides', '/es/guides'])
      expect(xml).toContain(`<url><loc>https://tools.jgb.solutions${loc}</loc><lastmod>2026-12-06</lastmod>`)
    expect(xml.match(/<url>/g)).toHaveLength(3)
    expect(xml.match(/hreflang="x-default" href="https:\/\/tools.jgb.solutions\/guides"/g)).toHaveLength(3)
    expect(xml).toContain('<xhtml:link rel="alternate" hreflang="es" href="https://tools.jgb.solutions/es/guides"/>')
    expect(xml).not.toContain('hreflang="ht"')
    expect(xml).toContain('xmlns:xhtml="http://www.w3.org/1999/xhtml"')
  })

  it('lists an English-only page once, without alternates', () => {
    const xml = sitemapXml([{ path: '/qr', lastmod: '2026-12-04' }])
    expect(xml.match(/<url>/g)).toHaveLength(1)
    expect(xml).not.toContain('xhtml:link')
  })
})
