import { expect, open, test } from './fixtures'

/**
 * The QR reader's camera, with Chromium's fake camera (it shows a test pattern and needs no prompt).
 * The camera is allowed only on a page loaded at /qr (security-headers.ts), so these check both ways
 * of getting there. A file of its own: launch options can't be set inside a describe group.
 */
test.use({
  permissions: ['camera'],
  launchOptions: { args: ['--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream'] },
})

test.describe('QR Code Scanner: camera', () => {
  test('links to the QR page load it in full, so the camera starts right away', async ({ page }) => {
    await open(page, '/')
    await Promise.all([page.waitForEvent('load'), page.locator('main a[href="/qr"]').first().click()])
    await page.locator('html[data-hydrated]').waitFor({ state: 'attached' })
    expect(new URL(await page.evaluate(() => performance.getEntriesByType('navigation')[0]?.name ?? '')).pathname).toBe('/qr')
    await page.getByRole('tab', { name: 'Scan' }).click()
    await page.getByRole('button', { name: 'Use camera' }).click()
    await expect(page.getByRole('status').filter({ hasText: 'Point the camera at a QR code' })).toBeVisible()
    await page.getByRole('button', { name: 'Stop camera' }).click()
  })

  test('arriving from another page, Use camera reloads the QR page and starts the camera', async ({ page }) => {
    await open(page, '/')
    // Move to the QR tool inside the site (no page load), as a visitor would.
    await page.evaluate(() => {
      history.pushState({}, '', '/qr')
      dispatchEvent(new PopStateEvent('popstate'))
    })
    await page.getByRole('tab', { name: 'Scan' }).click()
    await Promise.all([page.waitForEvent('load'), page.getByRole('button', { name: 'Use camera' }).click()])
    await expect(page.getByRole('status').filter({ hasText: 'Point the camera at a QR code' })).toBeVisible()
    await expect(page).toHaveURL(/\/qr#scan$/)
    expect(await page.evaluate(() => performance.getEntriesByType('navigation')[0]?.name)).toMatch(/\/qr(#.*)?$/)
    await page.getByRole('button', { name: 'Stop camera' }).click()
    await expect(page.getByRole('button', { name: 'Use camera' })).toBeVisible()
  })
})
