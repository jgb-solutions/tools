import { chromium } from '@playwright/test'
import { e2eAccessToken } from './access'
import { BASE_URL } from './env'

/**
 * Warm the server before tests run in parallel: loads each page once and exercises the Is It Down
 * server functions, so the first tests don't pay for cold starts (and it fails fast with a clear
 * error if the server is broken).
 */
export default async function globalSetup() {
  const browser = await chromium.launch()
  const access = await e2eAccessToken()
  const page = await browser.newPage({
    extraHTTPHeaders: { 'x-forwarded-for': '198.18.255.254', ...(access ? { 'cf-access-jwt-assertion': access } : {}) },
  })
  for (const path of ['/', '/text', '/admin/login', '/is-it-down']) {
    await page.goto(`${BASE_URL}${path}`)
    await page.locator('html[data-hydrated]').waitFor({ state: 'attached', timeout: 60_000 })
  }
  // Exercise the Is It Down server functions once (invalid input: no network, nothing saved).
  await page.getByLabel('Website URL').fill('x')
  await page.getByRole('button', { name: 'Check Status' }).click()
  await page.getByText('Enter a full domain, like example.com.').waitFor({ timeout: 60_000 })
  await browser.close()
}
