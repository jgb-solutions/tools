import { expect, open, test } from './fixtures'

const TOOL_PAGES = [
  ['/text', 'Text Anyone'],
  ['/is-it-down', 'Is It Down?'],
  ['/qr', 'QR Code Generator'],
  ['/thumbnail', 'Thumbnail'],
  ['/password-generator', 'Password Generator'],
  ['/my-ip', "What's My IP"],
  ['/image-compressor', 'Image Compressor'],
  ['/link-preview', 'Link Preview Checker'],
  ['/word-counter', 'Word Counter'],
  ['/proofreader', 'Proofreader'],
] as const

test.describe('How-to guides', () => {
  test('every tool page explains how to use it, linked from the top', async ({ page }) => {
    for (const [path] of TOOL_PAGES) {
      await open(page, path)
      const guide = page.getByRole('region', { name: 'How to use it' })
      expect(await guide.getByRole('listitem').count()).toBeGreaterThanOrEqual(3)
      await page.getByRole('link', { name: 'How to use it' }).click()
      await expect(guide.getByRole('heading', { name: 'How to use it' })).toBeInViewport()
    }
  })

  test('/guides has every tool, a table of contents and links to each tool', async ({ page }) => {
    await open(page, '/')
    await page.getByRole('banner').getByRole('link', { name: 'Guides' }).click()
    await expect(page).toHaveURL(/\/guides$/)
    await expect(page.getByRole('heading', { level: 1, name: 'How to use the tools' })).toBeVisible()

    for (const [path, name] of TOOL_PAGES) {
      const article = page.getByRole('article', { name })
      await expect(article.getByRole('heading', { level: 3 }).first()).toBeVisible()
      await expect(article.getByRole('link', { name: `Open ${name}` })).toHaveAttribute('href', path)
    }

    await page.getByRole('navigation', { name: 'Guides' }).getByRole('link', { name: 'Image Compressor' }).click()
    await expect(page).toHaveURL(/#image-compressor$/)
    await expect(page.getByRole('heading', { level: 2, name: 'Image Compressor' })).toBeInViewport()

    await page.getByRole('link', { name: 'Open Image Compressor' }).click()
    await expect(page).toHaveURL(/\/image-compressor$/)
  })

  test('the footer links to the guides', async ({ page }) => {
    await open(page, '/qr')
    await expect(page.getByRole('contentinfo').getByRole('link', { name: 'How-to guides' })).toHaveAttribute('href', '/guides')
  })
})

test.describe('Homepage layout', () => {
  const perRow = (page: import('@playwright/test').Page) =>
    page.getByRole('region', { name: 'Tools', exact: true }).evaluate((grid) => {
      // offsetTop ignores the cards' entrance animation (a transform).
      const tops = [...grid.children].map((c) => (c as HTMLElement).offsetTop)
      return tops.filter((t) => t === tops[0]).length
    })

  test('two tools per row on desktop, beside the sidebar', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 })
    await open(page, '/')
    expect(await perRow(page)).toBe(2)
  })

  test('two per row on tablets', async ({ page }) => {
    await page.setViewportSize({ width: 768, height: 1024 })
    await open(page, '/')
    expect(await perRow(page)).toBe(2)
  })

  test('one per row on phones @mobile', async ({ page }) => {
    await open(page, '/')
    expect(await perRow(page)).toBe(1)
    expect(await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth)).toBe(false)
  })
})
