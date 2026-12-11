import { expect, open, test } from './fixtures'

const SITE = 'https://tools.jgb.solutions'
const NETWORKS = ['WhatsApp', 'Facebook', 'X', 'Telegram', 'Pinterest', 'LinkedIn']

// Every shareable page shows the same share buttons: plain links (no third-party scripts), each
// carrying the page's own canonical URL; Pinterest also gets its 1200×630 share image.
test.describe('Share buttons', () => {
  for (const [path, label, image] of [
    ['/', 'Share Tools', 'home'],
    ['/guides', 'Share the guides', 'home'],
    ['/qr', 'Share this tool', 'qr-code'],
    ['/text', 'Share this tool', 'text-anyone'],
  ] as const) {
    test(`on ${path}`, async ({ page }) => {
      await open(page, path)
      const share = page.getByRole('region', { name: label })
      const url = encodeURIComponent(`${SITE}${path}`)
      for (const name of NETWORKS) {
        const link = share.getByRole('link', { name: `Share on ${name}` })
        await expect(link).toHaveAttribute('target', '_blank')
        await expect(link).toHaveAttribute('href', new RegExp(url.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')))
      }
      await expect(share.getByRole('link', { name: 'Share on Pinterest' })).toHaveAttribute(
        'href',
        new RegExp(encodeURIComponent(`${SITE}/og/${image}.jpg`).replace(/[.*+?^${}()|[\]\\]/g, '\\$&')),
      )
      await expect(share.getByRole('link', { name: 'Share by email' })).toHaveAttribute('href', /^mailto:\?subject=/)
      await expect(share.getByRole('button', { name: 'Copy link' })).toBeVisible()
    })
  }

  test('copy link puts the page URL on the clipboard', async ({ page, context }) => {
    await context.grantPermissions(['clipboard-read', 'clipboard-write'])
    await open(page, '/qr')
    await page.getByRole('button', { name: 'Copy link' }).click()
    await expect(page.getByRole('status').filter({ hasText: 'Link copied' })).toBeVisible()
    expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(`${SITE}/qr`)
  })

  test('legal pages have no share buttons', async ({ page }) => {
    for (const path of ['/privacy', '/terms', '/contact']) {
      await open(page, path)
      await expect(page.getByRole('link', { name: 'Share on WhatsApp' }), path).toHaveCount(0)
    }
  })
})
