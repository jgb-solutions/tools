import { test as base, expect, type Page } from '@playwright/test'
import { e2eAccessToken } from './access'
import { E2E_ADMIN } from './env'

let counter = 0

/**
 * Every test gets its own fake client IP (x-forwarded-for), so per-IP state — rate limits, the
 * admin login lockout — never leaks between tests running in parallel. On the Bun build it also
 * carries a Cloudflare Access token, as Access adds to every request it lets through (e2e/access.ts).
 */
export const test = base.extend({
  extraHTTPHeaders: async ({}, use, testInfo) => {
    counter++
    const ip = `198.18.${testInfo.workerIndex % 250}.${(counter % 250) + 1}`
    const access = await e2eAccessToken()
    await use({ 'x-forwarded-for': ip, ...(access ? { 'cf-access-jwt-assertion': access } : {}) })
  },
  /**
   * The production Content-Security-Policy is on during E2E runs (security-headers.ts). Any
   * violation in any test — a blocked script, image or request — fails that test, so every tool's
   * real flows double as a check that the policy doesn't break the site.
   */
  page: async ({ page }, use) => {
    const violations: string[] = []
    await page.exposeBinding('__reportCspViolation', (_source, text: string) => {
      violations.push(text)
    })
    await page.addInitScript(() => {
      document.addEventListener('securitypolicyviolation', (e) => {
        ;(window as unknown as { __reportCspViolation: (t: string) => void }).__reportCspViolation(
          `${e.violatedDirective} blocked ${e.blockedURI || '(inline)'} on ${location.pathname}`,
        )
      })
    })
    await use(page)
    expect(violations, 'Content-Security-Policy violations').toEqual([])
  },
})

export { expect }

export async function adminLogin(page: Page, password = E2E_ADMIN.password) {
  await open(page, '/admin/login')
  await page.getByLabel('Username').fill(E2E_ADMIN.username)
  await page.getByLabel('Password').fill(password)
  await page.getByRole('button', { name: 'Sign in' }).click()
  // Wait for the outcome: either we land on the dashboard or an error appears.
  await Promise.race([page.waitForURL(/\/admin$/), page.getByRole('alert').waitFor()])
}

/** Navigate and wait until React has hydrated (the server HTML alone isn't interactive yet). */
export async function open(page: Page, path: string) {
  await page.goto(path)
  await page.locator('html[data-hydrated]').waitFor({ state: 'attached' })
}
