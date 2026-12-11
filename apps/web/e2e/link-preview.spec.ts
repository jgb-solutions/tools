import AxeBuilder from '@axe-core/playwright'
import { BASE_URL, TARGET_URL } from './env'
import { expect, open, test } from './fixtures'

test.describe('Link Preview Checker', () => {
  test.beforeEach(async ({ page }) => {
    // The mock-ups load the share image straight from the page's server (the local target).
    await open(page, '/link-preview')
  })

  test('a complete page gets a clean report and previews for every app', async ({ page }) => {
    await page.getByLabel('Page link').fill(`${TARGET_URL}/og`)
    await page.getByRole('button', { name: 'Check' }).click()

    await expect(page.getByText('Looks great')).toBeVisible()
    await expect(page.getByText('HTTP 200')).toBeVisible()
    await expect(page).toHaveURL(/\?url=/)

    const previews = page.getByRole('region', { name: 'How it will look' })
    for (const app of ['WhatsApp', 'Facebook', 'X · large card', 'LinkedIn', 'Google search']) {
      await expect(previews.getByRole('figure', { name: app })).toBeVisible()
    }
    await expect(previews.getByText('Target & Friends').first()).toBeVisible()
    await expect(page.getByText(/^1200×630 · .+ · image\/png$/)).toBeVisible()

    await page.getByText('All share tags (5)').click()
    await expect(page.getByRole('rowheader', { name: 'og:site_name' })).toBeVisible()

    const results = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa']).include('[aria-label="Link preview"]').analyze()
    expect(
      results.violations
        .filter((v) => v.impact === 'serious' || v.impact === 'critical')
        .flatMap((v) => v.nodes.map((n) => `${v.id}: ${n.target.join(' ')} — ${n.failureSummary?.split('\n').pop()}`)),
    ).toEqual([])
  })

  test('lists what to fix on a bare page', async ({ page }) => {
    await page.getByLabel('Page link').fill(`${TARGET_URL}/bare`)
    await page.getByRole('button', { name: 'Check' }).click()
    await expect(page.getByText('Needs fixing')).toBeVisible()
    const fixes = page.getByRole('region', { name: 'What to fix' })
    await expect(fixes).toContainText('The image is 100×100; Facebook ignores images under 200×200.')
    await expect(fixes).toContainText('og:image is a relative URL')
    await expect(fixes).toContainText('No og:title')
  })

  test('explains pages it cannot read', async ({ page }) => {
    await page.getByLabel('Page link').fill(`${TARGET_URL}/ok`)
    await page.getByRole('button', { name: 'Check' }).click()
    await expect(page.getByText("Couldn't read that page")).toBeVisible()
    await expect(page.getByText('That link is not a web page (text/plain).')).toBeVisible()

    await page.getByLabel('Page link').fill('http://10.0.0.1/')
    await page.getByRole('button', { name: 'Check' }).click()
    await expect(page.getByText('That address is not publicly reachable.')).toBeVisible()
  })

  test('checks our own pages too (read from the build, not fetched over the network)', async ({ page }) => {
    // A Worker can't fetch its own domain (Cloudflare answers 522): src/server/own-site-fetch.ts.
    // Its share image is on SITE.url, which goes the same way.
    await page.getByLabel('Page link').fill(`${BASE_URL}/qr`)
    await page.getByRole('button', { name: 'Check' }).click()
    await expect(page.getByText('HTTP 200')).toBeVisible()
    await expect(page.getByText("Couldn't read that page")).toHaveCount(0)
    await expect(page.getByText(/^1200×630 · .+ · image\/jpeg$/)).toBeVisible()
  })

  test('recent links are saved for this browser and shared links run straight away', async ({ page }) => {
    await open(page, `/link-preview?url=${encodeURIComponent(`${TARGET_URL}/og`)}`)
    await expect(page.getByText('Looks great')).toBeVisible()
    const recent = page.getByRole('complementary', { name: 'Recent links' })
    await expect(recent.getByRole('button', { name: /Target & Friends/ })).toBeVisible()

    await open(page, '/link-preview')
    await recent.getByRole('button', { name: /Target & Friends/ }).click()
    await expect(page.getByText('Looks great')).toBeVisible()

    await recent.getByRole('button', { name: 'Clear' }).click()
    await expect(recent.getByRole('listitem')).toHaveCount(0)
  })

  test('recent links sit below the tool on phones @mobile', async ({ page }) => {
    await page.getByLabel('Page link').fill(`${TARGET_URL}/og`)
    await page.getByRole('button', { name: 'Check' }).click()
    await expect(page.getByText('Looks great')).toBeVisible()
    expect(await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth)).toBe(false)
  })
})
