import { BASE_URL, E2E_ADMIN, TARGET_URL } from './env'
import { accessHeaders } from './access'
import { adminLogin, expect, open, test } from './fixtures'

// These tests share one admin account on the test server, so run them in order.
test.describe.configure({ mode: 'serial' })

test.describe('Admin panel', () => {
  // Cloudflare Access guards the admin at the edge, and the Worker checks its token too (e2e/access.ts).
  test('without an Access token, admin pages are refused', async ({ playwright }) => {
    // Empty headers on purpose: new request contexts inherit the suite's, Access token included.
    const anonymous = await playwright.request.newContext({ baseURL: BASE_URL, extraHTTPHeaders: {} })
    for (const path of ['/admin', '/admin/login', '/admin/system']) {
      expect((await anonymous.get(path)).status(), path).toBe(403)
    }
    const forged = await playwright.request.newContext({ baseURL: BASE_URL, extraHTTPHeaders: { 'cf-access-jwt-assertion': 'a.b.c' } })
    expect((await forged.get('/admin/login')).status()).toBe(403)
    await anonymous.dispose()
    await forged.dispose()
  })

  test('requires sign-in for every admin page', async ({ page }) => {
    for (const path of ['/admin', '/admin/locations', '/admin/tools/is-it-down/lookups', '/admin/system', '/admin/account']) {
      await page.goto(path)
      await expect(page).toHaveURL(/\/admin\/login$/)
    }
  })

  test('admin data functions reject calls without a session', async ({ page, browser }) => {
    // Capture a real admin data request (production builds use opaque server-function ids)...
    await adminLogin(page)
    await expect(page).toHaveURL(/\/admin$/)
    // (the page also calls the public "who am I" function first, so match the System data itself)
    const captured = page.waitForResponse(async (r) => r.url().includes('/_serverFn/') && (await r.text()).includes('latencyMs'))
    await page.getByRole('link', { name: 'System' }).click()
    const req = (await captured).request()
    await expect(page.getByRole('heading', { level: 1, name: 'System' })).toBeVisible()

    // ...then replay it from a browser with no session (past Access): it must be refused.
    const anonymous = await browser.newContext({ extraHTTPHeaders: { 'x-forwarded-for': '198.19.0.30', ...(await accessHeaders()) } })
    const res = await anonymous.request.fetch(req.url(), {
      method: req.method(),
      headers: { 'x-tsr-serverFn': 'true', origin: BASE_URL, 'sec-fetch-site': 'same-origin' },
      data: req.postData() ?? undefined,
    })
    const body = await res.text()
    expect(body).toContain('UNAUTHORIZED')
    expect(body).not.toContain('latencyMs')
    await anonymous.close()
  })

  test('wrong password is refused', async ({ page }) => {
    await adminLogin(page, 'not the password')
    await expect(page.getByRole('alert')).toHaveText('Wrong username or password.')
    await expect(page).toHaveURL(/\/admin\/login$/)
  })

  test('locks out an IP after 5 failed attempts, even for the right password', async ({ page }) => {
    for (let i = 0; i < 5; i++) {
      await adminLogin(page, `wrong-${i}`)
      await expect(page.getByRole('alert')).toBeVisible()
    }
    await adminLogin(page)
    await expect(page.getByRole('alert')).toHaveText('Too many attempts. Try again in 15 minutes.')
  })

  test('first sign-in creates the admin; every section loads', async ({ page }) => {
    const errors: string[] = []
    page.on('pageerror', (e) => errors.push(e.message))

    await adminLogin(page)
    await expect(page).toHaveURL(/\/admin$/)
    await expect(page.getByRole('heading', { name: 'Overview' })).toBeVisible()

    const sections: [string, RegExp | string][] = [
      ['/admin/locations', 'Locations'],
      ['/admin/tools/text-anyone/usage', 'Text Anyone'],
      ['/admin/tools/is-it-down/usage', 'Is It Down?'],
      ['/admin/tools/qr-code/usage', 'QR Code Generator'],
      ['/admin/tools/thumbnail/usage', 'Thumbnail'],
      ['/admin/tools/password-generator/usage', 'Password Generator'],
      ['/admin/tools/my-ip/usage', "What's My IP"],
      ['/admin/tools/image-compressor/usage', 'Image Compressor'],
      ['/admin/tools/link-preview/usage', 'Link Preview Checker'],
      ['/admin/tools/word-counter/usage', 'Word Counter'],
      ['/admin/tools/proofreader/usage', 'Proofreader'],
      ['/admin/tools/is-it-down/lookups', 'Is It Down?'],
      ['/admin/tools/is-it-down/domains', 'Is It Down?'],
      ['/admin/system', 'System'],
      ['/admin/account', 'Account'],
    ]
    for (const [path, heading] of sections) {
      await open(page, path)
      await expect(page.getByRole('heading', { level: 1, name: heading })).toBeVisible()
      await expect(page.getByText('Something went wrong')).toHaveCount(0)
    }

    // Tool index redirects to its usage page; unknown tools are a 404.
    await open(page, '/admin/tools/text-anyone')
    await expect(page).toHaveURL(/\/admin\/tools\/text-anyone\/usage$/)
    const unknown = await page.goto('/admin/tools/nope/usage')
    expect(unknown?.status()).toBe(404)

    expect(errors).toEqual([])
  })

  test('a check on the site shows up in the lookup log with its location', async ({ page, browser }) => {
    // Run a check as a visitor (separate browser context, like a real user).
    const visitor = await browser.newContext({ extraHTTPHeaders: { 'x-forwarded-for': '198.19.0.10' } })
    const vp = await visitor.newPage()
    await open(vp, '/is-it-down')
    await vp.getByLabel('Website URL').fill(`${TARGET_URL}/ok`)
    await vp.getByRole('button', { name: 'Check Status' }).click()
    await expect(vp.getByText("It's UP!")).toBeVisible()
    await visitor.close()

    await adminLogin(page)
    await open(page, '/admin/tools/is-it-down/lookups?q=127.0.0.1')
    // Other tests check the same local server (some on purpose time out), so pick this test's
    // successful check rather than the newest row.
    const row = page
      .getByRole('row', { name: /127\.0\.0\.1/ })
      .filter({ has: page.getByRole('cell', { name: 'up', exact: true }) })
      .first()
    await expect(row).toBeVisible()
    await expect(row).toContainText('Haiti · OU') // DEV_FAKE_GEO on the test server

    // Domain detail page
    await row.getByRole('link', { name: '127.0.0.1' }).click()
    await expect(page).toHaveURL(/\/domains\/127\.0\.0\.1$/)
    await expect(page.getByRole('heading', { name: '127.0.0.1' })).toBeVisible()
  })

  test('lookups export as CSV with the active filters', async ({ page }) => {
    await adminLogin(page)
    await open(page, '/admin/tools/is-it-down/lookups?status=up')
    const [download] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: 'Export CSV' }).click()])
    const csv = await (await download.createReadStream()).toArray().then((chunks) => Buffer.concat(chunks).toString())
    const [header, ...rows] = csv.trim().split('\n')
    expect(header).toBe('checked_at,domain,status,http_status,response_ms,error,country,region')
    expect(rows.length).toBeGreaterThan(0)
    expect(rows.every((r) => r.split(',')[2] === 'up')).toBe(true)
  })

  test('pages render identically on server and browser in another locale and time zone', async ({ browser }) => {
    // Dates and numbers formatted with the visitor's locale/time zone would differ from the server's
    // HTML and break hydration (React error #418). A French browser in Tokyo catches that.
    const ctx = await browser.newContext({
      locale: 'fr-FR',
      timezoneId: 'Asia/Tokyo',
      extraHTTPHeaders: { 'x-forwarded-for': '198.19.0.40', ...(await accessHeaders()) },
    })
    const page = await ctx.newPage()
    const errors: string[] = []
    page.on('pageerror', (e) => errors.push(`${page.url()}: ${e.message}`))

    for (const path of [
      '/',
      '/text',
      '/is-it-down',
      '/qr',
      '/thumbnail',
      '/thumbnail/tiktok',
      '/password-generator',
      '/my-ip',
      '/image-compressor',
      '/link-preview',
      '/word-counter',
      '/proofreader',
    ])
      await open(page, path)
    await adminLogin(page)
    for (const path of [
      '/admin',
      '/admin/locations',
      '/admin/tools/is-it-down/usage',
      '/admin/tools/is-it-down/lookups',
      '/admin/tools/is-it-down/domains',
      '/admin/tools/is-it-down/domains/127.0.0.1',
      '/admin/system',
      '/admin/account',
    ]) {
      await open(page, path)
    }
    // Local times switch to the visitor's zone after hydration.
    await open(page, '/admin/tools/is-it-down/lookups')
    await expect(page.locator('tbody time').first()).not.toContainText('UTC')

    expect(errors).toEqual([])
    await ctx.close()
  })

  test('password change works and signs out other sessions', async ({ page, browser }) => {
    const newPassword = 'a brand new e2e passphrase'

    // A second session that should be signed out by the change.
    const other = await browser.newContext({ extraHTTPHeaders: { 'x-forwarded-for': '198.19.0.20', ...(await accessHeaders()) } })
    const op = await other.newPage()
    await adminLogin(op)
    await expect(op).toHaveURL(/\/admin$/)

    await adminLogin(page)
    await open(page, '/admin/account')
    await page.getByLabel('Current password').fill(E2E_ADMIN.password)
    await page.getByLabel('New password', { exact: true }).fill(newPassword)
    await page.getByLabel('Confirm new password').fill(newPassword)
    await page.getByRole('button', { name: 'Update password' }).click()
    // Earlier tests in this file left sessions open too, so the count is at least 1.
    await expect(page.getByRole('status')).toContainText(/Password updated\. Signed out [1-9]\d* other sessions?\./)

    await op.goto('/admin')
    await expect(op).toHaveURL(/\/admin\/login$/)
    await other.close()

    // Old password no longer works; new one does. Then restore it for the other tests.
    await page.getByRole('button', { name: /Sign out/ }).click()
    await adminLogin(page)
    await expect(page.getByRole('alert')).toHaveText('Wrong username or password.')
    await adminLogin(page, newPassword)
    await expect(page).toHaveURL(/\/admin$/)
    await open(page, '/admin/account')
    await page.getByLabel('Current password').fill(newPassword)
    await page.getByLabel('New password', { exact: true }).fill(E2E_ADMIN.password)
    await page.getByLabel('Confirm new password').fill(E2E_ADMIN.password)
    await page.getByRole('button', { name: 'Update password' }).click()
    await expect(page.getByRole('status')).toContainText('Password updated.')
  })

  test('sign out ends the session', async ({ page }) => {
    await adminLogin(page)
    await expect(page).toHaveURL(/\/admin$/)
    await page.getByRole('button', { name: /Sign out/ }).click()
    await expect(page).toHaveURL(/\/admin\/login$/)
    await page.goto('/admin')
    await expect(page).toHaveURL(/\/admin\/login$/)
  })
})
