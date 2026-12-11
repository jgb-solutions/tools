import { BASE_URL } from './env'
import { expect, test } from './fixtures'

const SITE = 'https://tools.jgb.solutions'

/** English is unprefixed; French and Spanish live under /fr and /es (lib/i18n.ts). Kreyòl was removed (2026-12-07). */
test.describe('Languages', () => {
  test('a French address is French, from the html lang to the canonical', async ({ page }) => {
    await page.goto('/fr')
    await expect(page.locator('html')).toHaveAttribute('lang', 'fr')
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Des outils gratuits qui fonctionnent, tout simplement')
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', `${SITE}/fr`)
    await expect(page.locator('meta[property="og:locale"]')).toHaveAttribute('content', 'fr_FR')
    expect(await page.title()).toContain('outils en ligne gratuits')
  })

  test('translated pages list every language and x-default', async ({ page }) => {
    for (const [path, english] of [
      ['/', '/'],
      ['/guides', '/guides'],
      ['/es/guides', '/guides'],
      ['/fr/privacy', '/privacy'],
      ['/es/terms', '/terms'],
      ['/contact', '/contact'],
    ]) {
      await page.goto(path)
      const links = page.locator('link[rel="alternate"][hreflang]')
      const hreflangs = await links.evaluateAll((els) => els.map((el) => el.getAttribute('hreflang')))
      expect(hreflangs.sort(), path).toEqual(['en', 'es', 'fr', 'x-default'])
      await expect(page.locator('link[rel="alternate"][hreflang="x-default"]')).toHaveAttribute('href', `${SITE}${english}`)
    }
  })

  test('a page not translated yet is kept out of search in other languages, pointing to the English page', async ({ page }) => {
    for (const path of ['/qr', '/word-counter', '/text']) {
      for (const locale of ['fr', 'es']) {
        await page.goto(`/${locale}${path}`)
        await expect(page.locator('meta[name="robots"]'), `/${locale}${path}`).toHaveAttribute('content', 'noindex, follow')
        await expect(page.locator('link[rel="canonical"]'), `/${locale}${path}`).toHaveAttribute('href', `${SITE}${path}`)
        await expect(page.locator('link[rel="alternate"][hreflang]'), `/${locale}${path}`).toHaveCount(0)
      }
      await page.goto(path)
      await expect(page.locator('meta[name="robots"][content*="noindex"]'), path).toHaveCount(0)
      await expect(page.locator('link[rel="canonical"]'), path).toHaveAttribute('href', `${SITE}${path}`)
    }
  })

  test('/en addresses move to the English page for good', async ({ request }) => {
    for (const [from, to] of [
      ['/en', '/'],
      ['/en/guides', '/guides'],
      ['/en/qr?text=hi', '/qr?text=hi'],
    ]) {
      const res = await request.get(`${BASE_URL}${from}`, { maxRedirects: 0 })
      expect(res.status(), from).toBe(301)
      expect(new URL(res.headers().location ?? '', BASE_URL).pathname + new URL(res.headers().location ?? '', BASE_URL).search).toBe(to)
    }
    // Never to another site.
    const res = await request.get(`${BASE_URL}/en//evil.example`, { maxRedirects: 0 })
    if (res.status() === 301) expect(new URL(res.headers().location ?? '', BASE_URL).host).toBe(new URL(BASE_URL).host)
  })

  test('Kreyòl addresses are gone: a 404, never a redirect', async ({ request }) => {
    for (const path of ['/ht', '/ht/', '/ht/guides', '/ht/qr', '/ht/privacy', '/ht//evil.example']) {
      const res = await request.get(`${BASE_URL}${path}`, { maxRedirects: 0 })
      expect(res.status(), path).toBe(404)
      expect(res.headers().location, path).toBeUndefined()
    }
  })

  test('the globe menu switches language, keeps the page and remembers the choice', async ({ page, context }) => {
    await page.goto('/guides')
    const menu = page.getByRole('banner').locator('details[data-languages]')
    await menu.locator('summary').click()
    const french = menu.getByRole('link', { name: 'Français' })
    await expect(french).toHaveAttribute('href', '/fr/guides')
    await expect(menu.getByRole('link', { name: 'English' })).toHaveAttribute('aria-current', 'true')
    await french.click()
    await expect(page).toHaveURL(/\/fr\/guides$/)
    await expect(page.locator('html')).toHaveAttribute('lang', 'fr')
    const cookie = (await context.cookies()).find((c) => c.name === 'locale')
    expect(cookie?.value).toBe('fr')
  })

  test('the footer lists the languages, linking to this page in each', async ({ page }) => {
    await page.goto('/es')
    const nav = page.getByRole('contentinfo').locator('nav[data-languages]')
    await expect(nav.getByRole('link')).toHaveCount(3)
    await expect(nav.getByRole('link', { name: 'English' })).toHaveAttribute('href', '/')
    await expect(nav.getByRole('link', { name: 'Kreyòl' })).toHaveCount(0)
  })

  test('links inside a French page stay in French', async ({ page }) => {
    await page.goto('/fr')
    await expect(page.getByRole('banner').getByRole('link').first()).toHaveAttribute('href', '/fr')
    await page
      .getByRole('contentinfo')
      .getByRole('link', { name: /guides/i })
      .first()
      .click()
    await expect(page).toHaveURL(/\/fr\/guides$/)
  })

  test.describe('a saved language', () => {
    // The first-visit switch skips automated browsers (navigator.webdriver); act like a person here.
    test.beforeEach(async ({ context }) => {
      await context.addInitScript(() => Object.defineProperty(navigator, 'webdriver', { get: () => false }))
    })
    const saveLocale = (locale: string) => [{ name: 'locale', value: locale, url: BASE_URL }]

    test('never moves a visitor off a prefixed address', async ({ page, context }) => {
      await context.addCookies(saveLocale('en'))
      await page.goto('/fr/guides')
      await expect(page.locator('html')).toHaveAttribute('data-hydrated', 'true')
      await page.waitForTimeout(500)
      await expect(page).toHaveURL(/\/fr\/guides$/)
      await expect(page.locator('html')).toHaveAttribute('lang', 'fr')
    })

    test('moves a visitor from the English address to their language', async ({ page, context }) => {
      await context.addCookies(saveLocale('fr'))
      await page.goto('/')
      await expect(page).toHaveURL(/\/fr$/)
      await expect(page.locator('html')).toHaveAttribute('lang', 'fr')
    })
  })

  test('the sitemap lists translated pages in every language, with their alternates', async ({ request }) => {
    const xml = await (await request.get(`${BASE_URL}/sitemap.xml`)).text()
    expect(xml).toContain('xmlns:xhtml="http://www.w3.org/1999/xhtml"')
    for (const loc of ['/', '/fr', '/es', '/guides', '/fr/guides', '/es/guides', '/fr/privacy', '/es/terms', '/fr/contact']) {
      expect(xml).toContain(`<loc>${SITE}${loc}</loc>`)
    }
    expect(xml).toContain(`<xhtml:link rel="alternate" hreflang="es" href="${SITE}/es/guides"/>`)
    expect(xml).not.toContain(`${SITE}/ht`)
    expect(xml).not.toContain(`<loc>${SITE}/fr/qr</loc>`)
  })
})
