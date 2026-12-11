import { TOOL_INFO, type CategoryId } from '@jgb/core/tools'
import { expect, open, test } from './fixtures'

// Counts follow the registry, so adding a tool doesn't break these tests.
const ALL = TOOL_INFO.length
const count = (category: CategoryId) => TOOL_INFO.filter((t) => t.category === category).length
const all = new RegExp(`^All ${ALL}$`)

const cards = (page: import('@playwright/test').Page) => page.getByRole('region', { name: 'Tools', exact: true }).getByRole('link')
const chip = (page: import('@playwright/test').Page, name: RegExp) =>
  page.getByRole('group', { name: 'Filter by category' }).getByRole('button', { name })

test.describe('Homepage tool filter', () => {
  test.beforeEach(async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 })
    await open(page, '/')
  })

  test('filters by category, with counts, and keeps it in the URL', async ({ page }) => {
    await expect(cards(page)).toHaveCount(ALL)
    await expect(chip(page, all)).toHaveAttribute('aria-pressed', 'true')

    await chip(page, new RegExp(`^Web ${count('web')}$`)).click()
    await expect(page).toHaveURL(/\?category=web$/)
    await expect(cards(page)).toHaveCount(count('web'))
    await expect(page.getByText(`Showing ${count('web')} of ${ALL} tools in Websites & network`)).toBeVisible()
    await expect(cards(page).filter({ hasText: "What's My IP" })).toBeVisible()

    // Shared links open filtered; "All" shows everything again.
    await open(page, '/?category=media')
    await expect(cards(page)).toHaveCount(count('media'))
    await expect(chip(page, new RegExp(`^Media ${count('media')}$`))).toHaveAttribute('aria-pressed', 'true')
    await chip(page, all).click()
    await expect(cards(page)).toHaveCount(ALL)
    await expect(page).toHaveURL(/\/$/)
  })

  test('search narrows the tools and the category counts', async ({ page }) => {
    await page.getByRole('searchbox', { name: 'Search tools' }).fill('wifi')
    await expect(cards(page)).toHaveCount(1)
    await expect(cards(page).first()).toContainText('QR Code Generator')
    await expect(page).toHaveURL(/\?q=wifi$/)
    await expect(chip(page, /^Security 0$/)).toBeDisabled()

    await page.getByRole('button', { name: 'Clear search' }).click()
    await expect(cards(page)).toHaveCount(ALL)
  })

  test('shows a friendly empty state and clears everything', async ({ page }) => {
    await page.getByRole('searchbox', { name: 'Search tools' }).fill('spreadsheet')
    await expect(page.getByText('No tools match your search')).toBeVisible()
    await page.getByRole('button', { name: 'Show all tools' }).click()
    await expect(cards(page)).toHaveCount(ALL)
    await expect(page.getByRole('searchbox', { name: 'Search tools' })).toHaveValue('')
  })

  test('"/" jumps to the search box and Escape clears it', async ({ page }) => {
    const box = page.getByRole('searchbox', { name: 'Search tools' })
    // The "/" listener is attached by an effect just after hydration, so on a slow CI machine the
    // first press can come too early: press again until the box has focus.
    await expect(async () => {
      await page.keyboard.press('/')
      await expect(box).toBeFocused({ timeout: 1000 })
    }).toPass()
    await page.keyboard.type('password')
    await expect(cards(page)).toHaveCount(1)
    await page.keyboard.press('Escape')
    await expect(box).toHaveValue('')
  })

  test('every category is a tappable pill on phones, no sideways scrolling @mobile', async ({ page }) => {
    await open(page, '/')
    for (const name of [
      all,
      new RegExp(`^Messaging ${count('messaging')}$`),
      new RegExp(`^Web ${count('web')}$`),
      new RegExp(`^Media ${count('media')}$`),
      /^Security 1$/,
    ])
      await expect(chip(page, name)).toBeInViewport()
    await chip(page, /^Security 1$/).tap()
    await expect(cards(page)).toHaveCount(1)
    expect(await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth)).toBe(false)
  })
})

test.describe('Homepage tool filter on a phone', () => {
  test('keeps the pills on one line, scrolled with arrows instead of a scrollbar @mobile', async ({ page }) => {
    await open(page, '/')
    const group = page.getByRole('group', { name: 'Filter by category' })
    const tops = await group.getByRole('button').evaluateAll((els) => els.map((el) => Math.round(el.getBoundingClientRect().top)))
    expect(new Set(tops).size).toBe(1)

    const left = page.getByRole('button', { name: 'Scroll categories left' })
    const right = page.getByRole('button', { name: 'Scroll categories right' })
    await expect(left).toBeDisabled()
    await expect(right).toBeEnabled()
    await right.click()
    await expect.poll(() => group.evaluate((el) => el.scrollLeft)).toBeGreaterThan(0)
    await expect(left).toBeEnabled()
  })
})
