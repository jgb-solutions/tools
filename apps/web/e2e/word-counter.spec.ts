import { expect, open, test } from './fixtures'

test.describe('Word Counter', () => {
  test.use({ permissions: ['clipboard-read', 'clipboard-write'] })

  test.beforeEach(async ({ page }) => {
    await open(page, '/word-counter')
  })

  const counts = (page: import('@playwright/test').Page) => page.getByLabel('Counts')

  test('starts at zero', async ({ page }) => {
    await expect(counts(page).getByText('Words', { exact: true }).locator('xpath=following-sibling::dd')).toHaveText('0')
    await expect(page.getByRole('button', { name: 'Copy text' })).toBeDisabled()
    await expect(page.getByText('Keywords appear here as you type')).toBeVisible()
  })

  test('counts as you type', async ({ page }) => {
    await page.getByLabel('Your text').fill('The quick brown fox jumps. The lazy dog sleeps!\n\nA new paragraph about the fox.')
    const value = (label: string) => counts(page).getByText(label, { exact: true }).locator('xpath=following-sibling::dd')
    await expect(value('Words')).toHaveText('15')
    await expect(value('Sentences')).toHaveText('3')
    await expect(value('Paragraphs')).toHaveText('2')
    await expect(value('Characters')).toHaveText('79')
    await expect(value('No spaces')).toHaveText('64')
    await expect(value('Reading time')).toHaveText('4 sec')
    await expect(value('Speaking time')).toHaveText('5 sec')
  })

  test('lists the top keywords without common words', async ({ page }) => {
    await page.getByLabel('Your text').fill('fox fox fox and the dog and the dog cat')
    const list = page.getByRole('list', { name: 'Top keywords' })
    const first = list.getByRole('listitem').first()
    await expect(first).toContainText('fox')
    await expect(first).toContainText('3')
    await expect(first).toContainText('30%')
    await expect(list.getByText('the', { exact: true })).toHaveCount(0)
    await expect(list.getByText('and', { exact: true })).toHaveCount(0)
  })

  test('copies the text and clears it', async ({ page }) => {
    const box = page.getByLabel('Your text')
    await box.fill('Copy this text please')
    await page.getByRole('button', { name: 'Copy text' }).click()
    await expect(page.getByRole('button', { name: 'Copied!' })).toBeVisible()
    expect(await page.evaluate(() => navigator.clipboard.readText())).toBe('Copy this text please')

    await page.getByRole('button', { name: 'Clear' }).click()
    await expect(box).toHaveValue('')
    await expect(page.getByRole('button', { name: 'Clear' })).toBeDisabled()
  })
})
