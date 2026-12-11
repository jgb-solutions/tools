import { BASE_URL } from './env'
import { expect, test } from './fixtures'

const PAGES: { path: string; type: string | undefined; image: string; parent?: string }[] = [
  { path: '/', type: undefined, image: 'home' },
  { path: '/text', type: 'WebApplication', image: 'text-anyone' },
  { path: '/is-it-down', type: 'WebApplication', image: 'is-it-down' },
  { path: '/qr', type: 'WebApplication', image: 'qr-code' },
  { path: '/thumbnail', type: 'WebApplication', image: 'thumbnail' },
  // Per-site pages of the Thumbnail tool: their breadcrumbs go through /thumbnail.
  { path: '/thumbnail/youtube', type: 'WebApplication', image: 'thumbnail', parent: '/thumbnail' },
  { path: '/thumbnail/tiktok', type: 'WebApplication', image: 'thumbnail', parent: '/thumbnail' },
  { path: '/thumbnail/instagram', type: 'WebApplication', image: 'thumbnail', parent: '/thumbnail' },
  { path: '/thumbnail/facebook', type: 'WebApplication', image: 'thumbnail', parent: '/thumbnail' },
  { path: '/password-generator', type: 'WebApplication', image: 'password-generator' },
  { path: '/my-ip', type: 'WebApplication', image: 'my-ip' },
  { path: '/image-compressor', type: 'WebApplication', image: 'image-compressor' },
  { path: '/link-preview', type: 'WebApplication', image: 'link-preview' },
  { path: '/word-counter', type: 'WebApplication', image: 'word-counter' },
  { path: '/proofreader', type: 'WebApplication', image: 'proofreader' },
  { path: '/guides', type: 'CollectionPage', image: 'home' },
  { path: '/privacy', type: 'WebPage', image: 'home' },
  { path: '/terms', type: 'WebPage', image: 'home' },
  { path: '/contact', type: 'ContactPage', image: 'home' },
]

const SITE = 'https://tools.jgb.solutions'

test.describe('SEO & social sharing', () => {
  for (const p of PAGES) {
    test(`complete tags and share image on ${p.path}`, async ({ page, request }) => {
      await page.goto(p.path)
      const meta = (sel: string) => page.locator(sel).first().getAttribute('content')

      const title = await page.title()
      const description = (await meta('meta[name="description"]')) ?? ''
      // Short pages like "Contact Us | Tools" (18) are fine; this only catches empty or bare titles.
      expect(title.length).toBeGreaterThanOrEqual(15)
      expect(title.length).toBeLessThanOrEqual(70)
      expect(description.length).toBeGreaterThanOrEqual(80)
      expect(description.length).toBeLessThanOrEqual(170)

      // One of each, with absolute URLs.
      for (const sel of ['meta[property="og:title"]', 'meta[property="og:image"]', 'meta[name="twitter:card"]', 'link[rel="canonical"]']) {
        await expect(page.locator(sel)).toHaveCount(1)
      }
      expect(await page.locator('link[rel="canonical"]').getAttribute('href')).toBe(`${SITE}${p.path === '/' ? '/' : p.path}`)
      expect(await meta('meta[property="og:url"]')).toBe(`${SITE}${p.path === '/' ? '/' : p.path}`)
      expect(await meta('meta[name="twitter:card"]')).toBe('summary_large_image')
      expect(await meta('meta[property="og:image:alt"]')).toBeTruthy()

      // The share image exists, is a JPEG, 1200×630, and small enough for WhatsApp previews.
      const image = await meta('meta[property="og:image"]')
      expect(image).toBe(`${SITE}/og/${p.image}.jpg`)
      const res = await request.get(`${BASE_URL}/og/${p.image}.jpg`)
      expect(res.status()).toBe(200)
      expect(res.headers()['content-type']).toContain('image/jpeg')
      const bytes = await res.body()
      expect(bytes.length).toBeLessThan(300 * 1024)
      const size = await page.evaluate(async (src) => {
        const img = new Image()
        img.src = src
        await img.decode()
        return [img.naturalWidth, img.naturalHeight]
      }, `/og/${p.image}.jpg`)
      expect(size).toEqual([1200, 630])

      // Structured data parses and describes the page; every page but the homepage has breadcrumbs.
      const blocks = await page.locator('script[type="application/ld+json"]').allTextContents()
      const [ld, ...rest] = blocks.map((text) => JSON.parse(text))
      if (p.path !== '/') {
        const trail = rest.find((b) => b['@type'] === 'BreadcrumbList')
        expect(trail.itemListElement.map((i: { item: string }) => i.item)).toEqual([
          `${SITE}/`,
          ...(p.parent ? [`${SITE}${p.parent}`] : []),
          `${SITE}${p.path}`,
        ])
      }
      if (p.type === 'CollectionPage') {
        expect(ld['@type']).toBe(p.type)
        expect(ld.url).toBe(`${SITE}${p.path}`)
        expect(ld.hasPart.length).toBe(PAGES.filter((x) => x.type === 'WebApplication' && !x.parent).length)
      } else if (p.type === 'WebPage' || p.type === 'ContactPage') {
        expect(ld['@type']).toBe(p.type)
        expect(ld.url).toBe(`${SITE}${p.path}`)
      } else if (p.type) {
        expect(ld['@type']).toBe(p.type)
        expect(ld.url).toBe(`${SITE}${p.path}`)
        expect(ld.offers.price).toBe('0')
      } else {
        expect(ld['@graph'].map((n: { '@type': string }) => n['@type'])).toEqual(['WebSite', 'ItemList'])
      }
    })
  }

  test('titles and descriptions are unique per page', async ({ page }) => {
    const seen = { titles: new Set<string>(), descriptions: new Set<string>() }
    for (const p of PAGES) {
      await page.goto(p.path)
      seen.titles.add(await page.title())
      seen.descriptions.add((await page.locator('meta[name="description"]').getAttribute('content')) ?? '')
    }
    expect(seen.titles.size).toBe(PAGES.length)
    expect(seen.descriptions.size).toBe(PAGES.length)
  })

  test('robots.txt welcomes search engines and AI search bots, and keeps AI training and SEO-tool crawlers out', async ({ request }) => {
    const text = await (await request.get(`${BASE_URL}/robots.txt`)).text()
    const groups = text.split(/\n\s*\n/).map((g) => g.split('\n').filter((l) => !l.startsWith('#')))
    const rulesFor = (agent: string) => groups.find((g) => g.includes(`User-agent: ${agent}`)) ?? []
    for (const bot of ['OAI-SearchBot', 'ChatGPT-User', 'Claude-SearchBot', 'Claude-User', 'PerplexityBot', 'Perplexity-User']) {
      expect(rulesFor(bot), bot).toContain('Allow: /')
    }
    for (const bot of ['GPTBot', 'ClaudeBot', 'Google-Extended', 'CCBot']) expect(rulesFor(bot), bot).toContain('Disallow: /')
    const seoTools = [
      'AhrefsBot',
      'AhrefsSiteAudit',
      'SemrushBot',
      'SiteAuditBot',
      'MJ12bot',
      'DotBot',
      'BLEXBot',
      'DataForSeoBot',
      'Barkrowler',
      'serpstatbot',
    ]
    for (const bot of seoTools) expect(rulesFor(bot), bot).toContain('Disallow: /')
    // Search engines have no group of their own, so they follow `*`: everything but /admin.
    for (const bot of ['Googlebot', 'Bingbot']) expect(rulesFor(bot), bot).toEqual([])
    expect(rulesFor('*')).toEqual(['User-agent: *', 'Allow: /', 'Disallow: /admin'])
    expect(text).toContain('Sitemap: https://tools.jgb.solutions/sitemap.xml')
  })

  test('sitemap lists every page with its last-changed date', async ({ request }) => {
    const xml = await (await request.get(`${BASE_URL}/sitemap.xml`)).text()
    for (const p of PAGES) expect(xml).toMatch(new RegExp(`<loc>${SITE}${p.path}</loc><lastmod>\\d{4}-\\d{2}-\\d{2}</lastmod>`))
  })
})

test.describe('Brand', () => {
  test('the header shows the logo, linking home', async ({ page }) => {
    await page.goto('/guides')
    const home = page.getByRole('banner').getByRole('link', { name: 'Tools home' })
    await expect(home.getByRole('img', { name: 'Tools' })).toBeVisible()
    await home.click()
    await expect(page).toHaveURL(/\/$/)
  })

  test('the footer says who is behind it: "A product of JGB Solutions"', async ({ page }) => {
    await page.goto('/')
    const parent = page.getByRole('contentinfo').getByRole('link', { name: 'A product of JGB Solutions' })
    await expect(parent).toHaveAttribute('href', 'https://jgb.solutions')
    await expect(parent.getByRole('img', { name: 'JGB Solutions' })).toBeVisible()
  })

  test('favicons, touch icon and manifest icons are served', async ({ page, request }) => {
    await page.goto('/')
    for (const href of ['/favicon.ico', '/favicon.svg', '/apple-touch-icon.png']) {
      await expect(page.locator(`head link[href="${href}"]`)).toHaveCount(1)
    }
    const manifest = await (await request.get('/site.webmanifest')).json()
    for (const icon of [{ src: '/favicon.ico' }, { src: '/favicon.svg' }, { src: '/apple-touch-icon.png' }, ...manifest.icons]) {
      const res = await request.get(icon.src)
      expect(res.status(), icon.src).toBe(200)
    }
  })
})

test.describe('Google AdSense', () => {
  test('ads.txt authorizes our publisher ID and every page carries the ownership tag', async ({ page, request }) => {
    const res = await request.get('/ads.txt')
    expect(res.status()).toBe(200)
    expect(res.headers()['content-type']).toContain('text/plain')
    expect((await res.text()).trim()).toBe('google.com, pub-1452812638164042, DIRECT, f08c47fec0942fa0')
    for (const path of ['/', '/qr', '/privacy']) {
      await page.goto(path)
      await expect(page.locator('meta[name="google-adsense-account"]')).toHaveAttribute('content', 'ca-pub-1452812638164042')
    }
  })
})

test.describe('Security headers', () => {
  test('every response carries the security headers', async ({ request }) => {
    for (const path of ['/', '/qr', '/admin/login', '/favicon.svg', '/api/rpc/myIp/get']) {
      const h = (path.startsWith('/api/') ? await request.post(path, { data: { json: null } }) : await request.get(path)).headers()
      // Pages get the strict nonce policy; API answers one that lets nothing run; static files
      // (served without the Worker) only the fixed headers below.
      if (path.startsWith('/api/')) {
        expect(h['content-security-policy'], path).toBe("default-src 'none'; frame-ancestors 'none'")
      } else if (path !== '/favicon.svg') {
        expect(h['content-security-policy'], path).toContain("frame-ancestors 'none'")
        expect(h['content-security-policy'], path).toContain("object-src 'none'")
        expect(h['content-security-policy'], path).toContain("'strict-dynamic'")
      }
      expect(h['x-frame-options'], path).toBe('DENY')
      expect(h['x-content-type-options'], path).toBe('nosniff')
      expect(h['referrer-policy'], path).toBe('strict-origin-when-cross-origin')
      // The camera is allowed only on the QR page, for its Scan tab (security-headers.ts).
      expect(h['permissions-policy'], path).toContain(path === '/qr' ? 'camera=(self)' : 'camera=()')
      expect(h['strict-transport-security'], path).toBe('max-age=31536000; includeSubDomains')
    }
  })

  test('hashed assets are cached for a year; pages are not', async ({ request }) => {
    const page = await request.get('/qr')
    expect(page.headers()['cache-control']).toBe('no-cache')
    const script = /\/assets\/[\w.-]+\.js/.exec(await page.text())?.[0]
    if (!script) throw new Error('No /assets script on /qr')
    expect((await request.get(script)).headers()['cache-control']).toBe('public, max-age=31536000, immutable')
  })

  test('each page gets its own CSP nonce, and every script on it carries that nonce', async ({ request }) => {
    const nonces = new Set<string>()
    for (let i = 0; i < 2; i++) {
      const res = await request.get('/qr')
      const nonce = /'nonce-([^']+)'/.exec(res.headers()['content-security-policy'] ?? '')?.[1]
      if (!nonce) throw new Error('No nonce in the Content-Security-Policy header')
      nonces.add(nonce)
      const scripts = (await res.text()).match(/<script\b[^>]*>/g) ?? []
      expect(scripts.length).toBeGreaterThan(0)
      for (const tag of scripts) expect(tag).toContain(`nonce="${nonce}"`)
    }
    expect(nonces.size).toBe(2)
  })

  test('the site cannot be embedded in another page', async ({ page, baseURL }) => {
    await page.setContent(`<iframe id="f" src="${baseURL}/admin/login"></iframe>`)
    const frame = page.frameLocator('#f')
    await expect(frame.getByLabel('Username')).toHaveCount(0)
  })
})
