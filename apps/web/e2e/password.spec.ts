import { expect, open, test } from './fixtures'

test.describe('Password Generator', () => {
  test.use({ permissions: ['clipboard-read', 'clipboard-write'] })

  test.beforeEach(async ({ page }) => {
    await open(page, '/password-generator')
  })

  const output = (page: import('@playwright/test').Page) => page.getByLabel('Generated password')

  test('makes a strong 20-character password and a new one on demand', async ({ page }) => {
    const out = page.getByLabel('Generated password')
    await expect(out).toHaveText(/^\S{20}$/)
    const first = await out.textContent()
    await expect(page.getByText('Very strong', { exact: true })).toBeVisible()

    await page.getByRole('button', { name: 'Generate a new one' }).click()
    await expect(out).not.toHaveText(first!)
  })

  test('options change the password', async ({ page }) => {
    const out = page.getByLabel('Generated password')
    await page.getByLabel(/Length/).fill('12')
    await page.getByLabel('Symbols (!@#…)').uncheck()
    await page.getByLabel('Uppercase (A–Z)').uncheck()
    await expect(out).toHaveText(/^[a-z0-9]{12}$/)

    // The last character type can't be turned off.
    await page.getByLabel('Numbers (0–9)').uncheck()
    await expect(page.getByLabel('Lowercase (a–z)')).toBeChecked()
    await expect(page.getByLabel('Lowercase (a–z)')).toBeDisabled()
    await expect(out).toHaveText(/^[a-z]{12}$/)
  })

  test('makes passphrases from real words', async ({ page }) => {
    await page.getByRole('tab', { name: 'passphrase' }).click()
    const out = page.getByLabel('Generated passphrase')
    await expect(out).toHaveText(/^([A-Z][a-z]+\d{0,2}-){4}[A-Z][a-z]+\d{0,2}$/)
    await page.getByLabel('Separator').selectOption(' ')
    await page.getByLabel('Add a number').uncheck()
    await expect(out).toHaveText(/^([A-Z][a-z]+ ){4}[A-Z][a-z]+$/)
  })

  test('copies to the clipboard', async ({ page }) => {
    await expect(output(page)).toHaveText(/\S{20}/)
    const value = await output(page).textContent()
    await page.getByRole('button', { name: 'Copy', exact: true }).click()
    await expect(page.getByRole('button', { name: 'Copied!' })).toBeVisible()
    expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(value)
  })
})
