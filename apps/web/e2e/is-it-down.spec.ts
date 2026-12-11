import { BASE_URL, TARGET_URL } from './env'
import { expect, open, test } from './fixtures'

async function check(page: import('@playwright/test').Page, target: string) {
  await page.getByLabel('Website URL').fill(target)
  await page.getByRole('button', { name: 'Check Status' }).click()
}

test.describe('Is It Down', () => {
  test.beforeEach(async ({ page }) => {
    await open(page, '/is-it-down')
  })

  test('reports a reachable site as up, with status and response time', async ({ page }) => {
    await check(page, `${TARGET_URL}/ok`)
    await expect(page.getByText("It's UP!")).toBeVisible()
    await expect(page.locator('dt', { hasText: 'HTTP' }).locator('+ dd')).toHaveText('200')
    await expect(page.getByText(/\d+ ms/).first()).toBeVisible()
  })

  test('reports our own site as up (read from the build: a Worker cannot fetch its own domain)', async ({ page }) => {
    await check(page, BASE_URL)
    await expect(page.getByText("It's UP!")).toBeVisible()
    await expect(page.locator('dt', { hasText: 'HTTP' }).locator('+ dd')).toHaveText('200')
  })

  test('reports a 5xx response as down (the server answered, but with an error)', async ({ page }) => {
    await check(page, `${TARGET_URL}/error`)
    await expect(page.getByText('Server error', { exact: true })).toBeVisible()
    await expect(page.locator('dt', { hasText: 'HTTP' }).locator('+ dd')).toHaveText('503')
  })

  test('follows redirects and shows where they ended', async ({ page }) => {
    await check(page, `${TARGET_URL}/redirect`)
    await expect(page.getByText("It's UP!")).toBeVisible()
    await expect(page.locator('dt', { hasText: 'Redirected to' }).locator('+ dd')).toHaveText(`${TARGET_URL}/ok`)
  })

  test('reports a refused connection as unreachable', async ({ page }) => {
    // A closed port on the test machine (not one of fetch's blocked "bad ports" like :1).
    await check(page, 'http://127.0.0.1:45987')
    await expect(page.getByText("Can't reach it")).toBeVisible()
    // Workers says "Connection refused or dropped.", Bun "Connection refused." (the E2E server on Bun checks in-process).
    await expect(page.getByText(/^Connection refused/)).toBeVisible()
  })

  test('blocks private and internal addresses (SSRF protection)', async ({ page }) => {
    for (const target of ['http://127.0.0.2', 'http://10.0.0.1', 'http://169.254.169.254/latest/meta-data']) {
      await check(page, target)
      await expect(page.getByText('That address is not publicly reachable.')).toBeVisible()
    }
  })

  test('rejects non-web input', async ({ page }) => {
    await check(page, 'localhost')
    await expect(page.getByText('Enter a full domain, like example.com.')).toBeVisible()
  })

  test('keeps recent checks for this browser and rechecks with one click', async ({ page }) => {
    await check(page, `${TARGET_URL}/ok`)
    await expect(page.getByText("It's UP!")).toBeVisible()

    const recent = page.getByRole('complementary', { name: 'Recent checks' })
    await expect(recent.getByRole('button', { name: /127\.0\.0\.1/ })).toBeVisible()

    // Survives a reload (stored server-side against this browser's device cookie).
    await page.reload()
    await page.locator('html[data-hydrated]').waitFor({ state: 'attached' })
    await recent.getByRole('button', { name: /127\.0\.0\.1/ }).click()
    await expect(page.getByText("It's UP!")).toBeVisible()

    await recent.getByRole('button', { name: 'Clear' }).click()
    await expect(recent.getByRole('button', { name: /127\.0\.0\.1/ })).toHaveCount(0)
  })

  test('rate-limits after 20 checks a minute', async ({ page }) => {
    // Limits count per clock minute, so a run can straddle a boundary (e.g. 11 + 10 checks).
    // 41 checks guarantee one window exceeds 20; at least 20 must get through first.
    // Invalid input still counts, and returns instantly without any network request.
    let allowed = 0
    for (let i = 0; i < 41; i++) {
      await page.getByLabel('Website URL').fill('x')
      const response = page.waitForResponse((r) => r.url().includes('/_serverFn/') && r.request().method() === 'POST')
      await page.getByRole('button', { name: 'Check Status' }).click()
      await response
      await expect(page.getByText(/Enter a full domain|Slow down a little/)).toBeVisible()
      if (await page.getByText('Slow down a little').isVisible()) break
      allowed++
    }
    expect(allowed).toBeGreaterThanOrEqual(20)
    expect(allowed).toBeLessThan(41)
    await expect(page.getByText(/Try again in \d+ (seconds|minutes)/)).toBeVisible()
  })

  test('puts recent checks beside the checker on desktop', async ({ page }) => {
    const form = await page.locator('form').boundingBox()
    const aside = await page.getByRole('complementary', { name: 'Recent checks' }).boundingBox()
    expect(aside!.x).toBeGreaterThan(form!.x + form!.width)
  })

  test('stacks recent checks under the checker on phones @mobile', async ({ page }) => {
    await check(page, `${TARGET_URL}/ok`)
    await expect(page.getByText("It's UP!")).toBeVisible()
    const form = await page.locator('form').boundingBox()
    const aside = await page.getByRole('complementary', { name: 'Recent checks' }).boundingBox()
    expect(aside!.y).toBeGreaterThan(form!.y + form!.height)
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth)
    expect(overflow).toBe(false)
  })
})
