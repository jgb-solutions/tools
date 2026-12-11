import { expect, open, test } from './fixtures'

test.describe("What's My IP", () => {
  test('shows the visitor IP and approximate location', async ({ browser }) => {
    const ctx = await browser.newContext({ extraHTTPHeaders: { 'x-forwarded-for': '203.0.113.7' }, timezoneId: 'Europe/Paris' })
    const p = await ctx.newPage()
    await open(p, '/my-ip')
    await expect(p.getByRole('status', { name: 'IP address' })).toHaveText('203.0.113.7')
    await expect(p.getByText('Your public IP address · IPv4')).toBeVisible()
    // Fake location on the test server (DEV_FAKE_GEO / DEV_FAKE_CITY / DEV_FAKE_TIMEZONE).
    await expect(p.getByText('Haiti', { exact: false }).first()).toBeVisible()
    await expect(p.getByText('Port-au-Prince, OU')).toBeVisible()
    await expect(p.getByText('America/Port-au-Prince')).toBeVisible()
    // Browser details fill in after hydration; a different device zone hints at a VPN.
    await expect(p.getByText('Europe/Paris')).toBeVisible()
    await expect(p.getByText(/a VPN or proxy\?/)).toBeVisible()
    await ctx.close()
  })

  test('recognises IPv6 and copies the address', async ({ browser }) => {
    const ctx = await browser.newContext({
      extraHTTPHeaders: { 'x-forwarded-for': '2001:db8::42' },
      permissions: ['clipboard-read', 'clipboard-write'],
    })
    const p = await ctx.newPage()
    await open(p, '/my-ip')
    await expect(p.getByRole('status', { name: 'IP address' })).toHaveText('2001:db8::42')
    await expect(p.getByText('Your public IP address · IPv6')).toBeVisible()
    await p.getByRole('button', { name: 'Copy IP' }).click()
    await expect(p.getByRole('button', { name: 'Copied!' })).toBeVisible()
    expect(await p.evaluate(() => navigator.clipboard.readText())).toBe('2001:db8::42')
    await ctx.close()
  })

  test('each visitor sees their own address, never a cached one', async ({ browser }) => {
    for (const ip of ['198.51.100.1', '198.51.100.2']) {
      const ctx = await browser.newContext({ extraHTTPHeaders: { 'x-forwarded-for': ip } })
      const p = await ctx.newPage()
      await open(p, '/my-ip')
      await expect(p.getByRole('status', { name: 'IP address' })).toHaveText(ip)
      await ctx.close()
    }
  })

  test('fits on a phone @mobile', async ({ page }) => {
    await open(page, '/my-ip')
    await expect(page.getByRole('status', { name: 'IP address' })).toBeVisible()
    expect(await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth)).toBe(false)
  })
})
