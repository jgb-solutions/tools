import type { Page } from '@playwright/test'
import { expect, open, test } from './fixtures'

/** The checker's first load (about 20 MB uncompressed from the local preview) can take a while. */
const LOAD = { timeout: 60_000 }

const box = (page: Page) => page.getByLabel('Your English text')
const status = (page: Page) => page.locator('#proof-status')
const suggestions = (page: Page) => page.getByRole('complementary', { name: 'Suggestions' })
const card = (page: Page, text: string | RegExp) => suggestions(page).locator('article').filter({ hasText: text })

test.describe('Proofreader', () => {
  test.use({ permissions: ['clipboard-read', 'clipboard-write'] })

  test.beforeEach(async ({ page }) => {
    await open(page, '/proofreader')
  })

  test('says it checks English only and starts empty', async ({ page }) => {
    await expect(page.getByRole('heading', { name: 'Proofreader', level: 1 })).toBeVisible()
    await expect(status(page)).toHaveText('Checks English as you type.')
    await expect(page.getByText('Checked on your device — never sent or stored')).toBeVisible()
    await expect(page.getByRole('button', { name: 'Fix all' })).toBeDisabled()
  })

  test('underlines mistakes in the example and fixes one in a tap', async ({ page }) => {
    await page.getByRole('button', { name: 'Try an example' }).click()
    await expect(status(page)).toHaveText(/\d+ suggestions?/, LOAD)

    const spelling = card(page, 'recieved')
    await expect(spelling).toContainText('Spelling')
    await spelling.getByRole('button', { name: 'received', exact: true }).click()
    await expect(box(page)).toHaveValue(/I received a message/)
    await expect(card(page, 'recieved')).toHaveCount(0)

    // "A email": the fix keeps the capital as a word, not "AN".
    await card(page, 'indefinite article').getByRole('button', { name: 'An', exact: true }).click()
    await expect(box(page)).toHaveValue(/An email with a typo/)
  })

  test('ignores a suggestion, then fixes everything else', async ({ page }) => {
    await page.getByRole('button', { name: 'Try an example' }).click()
    await expect(status(page)).toHaveText(/\d+ suggestions?/, LOAD)

    await card(page, 'repeat this word').getByRole('button', { name: 'Ignore' }).click()
    await expect(card(page, 'repeat this word')).toHaveCount(0)

    await page.getByRole('button', { name: /^Fix all \(\d+\)$/ }).click()
    await expect(status(page)).toHaveText('No mistakes found.', LOAD)
    await expect(box(page)).toHaveValue(/^There are many reasons/)
    await expect(box(page)).toHaveValue(/was was hard/)
  })

  test('follows the English variant and remembers it', async ({ page }) => {
    await box(page).fill('I like the colour of the sky.')
    await expect(status(page)).toHaveText('1 suggestion', LOAD)
    await expect(card(page, 'colour')).toBeVisible()

    await page.getByLabel('English variant').selectOption('british')
    await expect(status(page)).toHaveText('No mistakes found.')

    await page.reload()
    await page.locator('html[data-hydrated]').waitFor({ state: 'attached' })
    await expect(page.getByLabel('English variant')).toHaveValue('british')
  })

  test('copies and clears the text', async ({ page }) => {
    await box(page).fill('Copy this text please')
    await page.getByRole('button', { name: 'Copy text' }).click()
    await expect(page.getByRole('button', { name: 'Copied!' })).toBeVisible()
    expect(await page.evaluate(() => navigator.clipboard.readText())).toBe('Copy this text please')

    await page.getByRole('button', { name: 'Clear' }).click()
    await expect(box(page)).toHaveValue('')
  })

  test('never sends the text anywhere', async ({ page }) => {
    const secret = 'Zorblaxian quintessence recieved'
    const leaks: string[] = []
    page.on('request', (request) => {
      const body = request.postData() ?? ''
      if (request.url().includes('Zorblaxian') || body.includes('Zorblaxian')) leaks.push(`${request.method()} ${request.url()}`)
    })
    await box(page).fill(secret)
    await expect(status(page)).toHaveText(/\d+ suggestions?/, LOAD)
    await page.getByRole('button', { name: 'Copy text' }).click()
    expect(leaks).toEqual([])
  })
})
