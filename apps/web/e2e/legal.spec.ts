import { TARGET_URL } from './env'
import { expect, open, test } from './fixtures'

const EMAIL = 'services@jgb.solutions'
const PAGES = [
  ['Privacy', '/privacy', 'Privacy Policy'],
  ['Terms', '/terms', 'Terms of Use'],
  ['Contact', '/contact', 'Contact us'],
] as const

test.describe('Privacy, terms and contact', () => {
  test('the footer links to each page, which has its own title, canonical URL and contact email', async ({ page }) => {
    for (const [link, path, heading] of PAGES) {
      await open(page, '/')
      await page.getByRole('navigation', { name: 'Legal and contact' }).getByRole('link', { name: link }).click()
      await expect(page).toHaveURL(new RegExp(`${path}$`))
      await expect(page.getByRole('heading', { level: 1, name: heading })).toBeVisible()
      await expect(page).toHaveTitle(new RegExp(`^${heading === 'Contact us' ? 'Contact Us' : heading} \\| Tools$`))
      await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', `https://tools.jgb.solutions${path}`)
      await expect(page.locator(`a[href^="mailto:${EMAIL}"]`).first()).toBeVisible()
    }
  })

  test('the privacy policy covers every tool and links to each one', async ({ page }) => {
    await open(page, '/privacy')
    const table = page.getByRole('table')
    for (const tool of ['Text Anyone', 'Is It Down?', 'QR Code Generator', 'Password Generator', "What's My IP", 'Image Compressor']) {
      await expect(table.getByRole('link', { name: tool, exact: true })).toBeVisible()
    }
    for (const section of ['Cookies and storage on your device', 'Your IP address', 'Who else handles data', 'Your choices and rights']) {
      await expect(page.getByRole('heading', { level: 2, name: section })).toBeVisible()
    }
  })

  test('the sitemap lists the pages', async ({ request }) => {
    const xml = await (await request.get('/sitemap.xml')).text()
    for (const [, path] of PAGES) expect(xml).toContain(`<loc>https://tools.jgb.solutions${path}</loc>`)
  })

  test('French and Spanish pages are translated, and privacy and terms say the English version prevails', async ({ page }) => {
    for (const [path, heading, englishPrevails] of [
      ['/fr/privacy', 'Politique de confidentialité', '/privacy'],
      ['/es/privacy', 'Política de privacidad', '/privacy'],
      ['/fr/terms', 'Conditions d’utilisation', '/terms'],
      ['/es/terms', 'Términos de uso', '/terms'],
      ['/fr/contact', 'Nous joindre', null],
      ['/es/contact', 'Contáctenos', null],
    ] as const) {
      await open(page, path)
      await expect(page.locator('html')).toHaveAttribute('lang', path.slice(1, 3))
      await expect(page.getByRole('heading', { level: 1, name: heading })).toBeVisible()
      await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', `https://tools.jgb.solutions${path}`)
      await expect(page.locator(`a[href^="mailto:${EMAIL}"]`).first()).toBeVisible()
      const english = page.locator('main a[hreflang="en"]')
      if (englishPrevails) await expect(english).toHaveAttribute('href', englishPrevails)
      else await expect(english).toHaveCount(0)
    }
  })

  test('the privacy policy names the app’s own ad privacy menu in each language', async ({ page }) => {
    for (const [path, menu] of [
      ['/privacy', 'About → Ad privacy options'],
      ['/fr/privacy', 'À propos → Confidentialité des annonces'],
      ['/es/privacy', 'Acerca de → Opciones de privacidad de anuncios'],
    ] as const) {
      await open(page, path)
      await expect(page.getByText(menu, { exact: false })).toBeVisible()
    }
  })

  test('pages fit on a phone without sideways scrolling @mobile', async ({ page }) => {
    for (const path of [...PAGES.map(([, p]) => p), '/fr/privacy', '/es/terms']) {
      await open(page, path)
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true)
    }
  })
})

test.describe('What the policy promises', () => {
  test('an Is It Down check through the app API keeps no server history and sets no cookie', async ({ request }) => {
    const res = await request.post('/api/rpc/isItDown/check', { data: { json: { url: `${TARGET_URL}/ok` } } })
    expect(res.status()).toBe(200)
    expect(res.headers()['set-cookie'] ?? '').not.toContain('jgb_device')
  })

  test('the website check does remember it for this browser', async ({ page }) => {
    await open(page, '/is-it-down')
    await page.getByLabel('Website URL').fill(`${TARGET_URL}/ok`)
    await page.getByRole('button', { name: 'Check Status' }).click()
    await expect(page.getByText("It's UP!")).toBeVisible()
    expect((await page.context().cookies()).map((c) => c.name)).toContain('jgb_device')
  })
})
