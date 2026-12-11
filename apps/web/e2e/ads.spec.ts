import type { Locator, Page } from '@playwright/test'
import { expect, open, test } from './fixtures'

// E2E builds aren't the production build, so the slot shows its stand-in box instead
// of a real ad (same size). What matters here is where slots appear and that their size is reserved.
const slot = (page: Page) => page.getByRole('complementary', { name: 'Advertisement' })

test.describe('Ad slots', () => {
  test('each tool page has three slots, full-width 250 px boxes on large screens, the first after the tool and its FAQ', async ({
    page,
  }) => {
    await open(page, '/qr')
    await expect(slot(page)).toHaveCount(3)
    for (const box of await slot(page).locator('> div').all()) {
      await expect(box).toHaveCSS('height', '250px')
      // As wide as the page's content column (max-w-4xl), not a thin leaderboard.
      expect((await box.boundingBox())?.width).toBeGreaterThan(800)
    }
    // Never next to the tool: the first slot sits below the FAQ, the next ones below "How to use".
    // Positions are from the top of the page, so scrolling doesn't change them.
    const edges = (locator: Locator) =>
      locator.evaluate((el) => {
        const r = el.getBoundingClientRect()
        return { top: r.top + window.scrollY, bottom: r.bottom + window.scrollY }
      })
    const ads = await Promise.all((await slot(page).all()).map(edges))
    const faq = await edges(page.locator('section[aria-labelledby="faq-heading"]'))
    const howTo = await edges(page.locator('section[aria-labelledby="how-to-use"]'))
    expect(ads[0].top).toBeGreaterThan(faq.bottom)
    expect(ads[0].bottom).toBeLessThan(howTo.top)
    expect(ads[1].top).toBeGreaterThan(howTo.bottom)
  })

  test('the homepage has two slots and the guides three', async ({ page }) => {
    await open(page, '/')
    await expect(slot(page)).toHaveCount(2)
    await open(page, '/guides')
    await expect(slot(page)).toHaveCount(3)
  })

  test('the slot spans the column and is 280 px tall on phones @mobile', async ({ page }) => {
    await open(page, '/password-generator')
    const box = slot(page).locator('div').first()
    await expect(box).toHaveCSS('height', '280px')
    const width = (await box.boundingBox())?.width ?? 0
    expect(width).toBeGreaterThan(300)
    expect(width).toBeLessThanOrEqual(page.viewportSize()?.width ?? 0)
  })

  test('legal, contact, sign-in and error pages have no ads', async ({ page }) => {
    for (const path of ['/privacy', '/terms', '/contact', '/admin/login', '/no-such-page']) {
      await open(page, path)
      await expect(slot(page), path).toHaveCount(0)
    }
  })
})
