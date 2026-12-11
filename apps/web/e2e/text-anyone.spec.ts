import { expect, open, test } from './fixtures'

test.describe('Homepage', () => {
  test('lists every tool and links to it', async ({ page }) => {
    await open(page, '/')
    await expect(page.getByRole('heading', { level: 1 })).toContainText('Free tools that just work')
    await page
      .getByRole('region', { name: 'Tools', exact: true })
      .getByRole('link', { name: /Text Anyone/ })
      .click()
    await expect(page).toHaveURL(/\/text$/)
    await expect(page).toHaveTitle(/^Text Any Number .+: Free, No Sign-up \| Tools$/)
  })

  test('every page credits the builder and shows no version badge', async ({ page }) => {
    for (const path of [
      '/',
      '/text',
      '/is-it-down',
      '/qr',
      '/thumbnail',
      '/password-generator',
      '/my-ip',
      '/image-compressor',
      '/link-preview',
      '/word-counter',
      '/proofreader',
    ]) {
      await open(page, path)
      const credit = page.getByRole('contentinfo').getByRole('link', { name: 'JGB Solutions' })
      await expect(credit).toHaveAttribute('href', 'https://jgb.solutions')
      await expect(page.getByRole('banner').first()).not.toContainText(/v\d+\.\d+/)
      if (path !== '/') {
        const share = page.getByRole('region', { name: 'Share this tool' })
        await expect(share.getByRole('link', { name: 'Share on WhatsApp' })).toHaveAttribute('href', /wa\.me\/\?text=/)
        await expect(share.getByRole('link', { name: 'Share on X' })).toHaveAttribute('href', /^https:\/\/x\.com\/intent\/post\?/)
        await expect(page.getByRole('banner').getByRole('link', { name: 'All tools' })).toHaveAttribute('href', '/')
      }
    }
  })

  test('unknown pages show the 404 page', async ({ page }) => {
    const res = await page.goto('/definitely-not-here')
    expect(res?.status()).toBe(404)
    await expect(page.getByRole('heading', { level: 1, name: 'This one’s not in the toolbox' })).toBeVisible()
    // Never indexed, and the wall of tools is the way out.
    await expect(page.locator('meta[name="robots"][content*="noindex"]')).toHaveCount(1)
    await expect(page.getByRole('navigation', { name: 'Tools' }).getByRole('link', { name: 'QR Code Generator' })).toHaveAttribute(
      'href',
      '/qr',
    )
  })
})

test.describe('Text Anyone', () => {
  test.beforeEach(async ({ page }) => {
    await open(page, '/text')
  })

  test('rejects an invalid number', async ({ page }) => {
    const phone = page.getByLabel('Phone Number')
    await phone.fill('123')
    await phone.blur()
    await expect(page.getByText('Enter a valid number for the selected country.')).toBeVisible()
    // No valid number → the action has no href and is marked disabled.
    const action = page.locator('a[aria-disabled="true"]', { hasText: 'Enter a valid number' })
    await expect(action).toBeVisible()
    await expect(action).not.toHaveAttribute('href')
  })

  test('a pasted international number picks its country and builds the chat link', async ({ page }) => {
    await page.getByLabel('Phone Number').fill('+509 3456 7890')
    await expect(page.getByRole('button', { name: /\+509/ })).toBeVisible()
    await page.getByLabel(/Message/).fill('Hello & bye?')

    const chat = page.getByRole('link', { name: 'Chat on WhatsApp' })
    await expect(chat).toHaveAttribute('href', 'https://wa.me/50934567890?text=Hello%20%26%20bye%3F')
  })

  test('typing a +number after existing digits still works', async ({ page }) => {
    const phone = page.getByLabel('Phone Number')
    await phone.pressSequentially('123')
    await phone.pressSequentially('+44 7400 123456')
    await expect(page.getByRole('button', { name: /\+44/ })).toBeVisible()
    await expect(page.getByRole('link', { name: 'Chat on WhatsApp' })).toHaveAttribute('href', 'https://wa.me/447400123456')
  })

  test('switching platform changes the link; Telegram shows a reachability note', async ({ page }) => {
    await page.getByLabel('Phone Number').fill('+1 415 555 2671')
    await page.getByRole('button', { name: /WhatsApp/ }).click()
    await page.getByRole('option', { name: /Telegram/ }).click()
    await expect(page.getByRole('link', { name: 'Chat on Telegram' })).toHaveAttribute('href', 'https://t.me/+14155552671')
    await expect(page.getByText(/Telegram only opens the chat/)).toBeVisible()
  })

  test('country picker works from the keyboard', async ({ page }) => {
    await page.getByRole('button', { name: /\+\d+/ }).click()
    const search = page.getByPlaceholder('Search country or +code…')
    await search.fill('france')
    await search.press('Enter')
    await expect(page.getByRole('button', { name: /\+33/ })).toBeVisible()
    await expect(page.getByLabel('Phone Number')).toBeFocused()
  })

  test('recent numbers are saved on the device and can be reused', async ({ page, context }) => {
    // Don't actually open WhatsApp: block the new tab.
    await context.route(/wa\.me/, (route) => route.abort())
    await page.getByLabel('Phone Number').fill('+509 3456 7890')
    await page.getByRole('link', { name: 'Chat on WhatsApp' }).click()

    await expect(page.getByRole('button', { name: 'Remove +509 34 56 7890' })).toBeVisible()

    await page.reload()
    await page.locator('html[data-hydrated]').waitFor({ state: 'attached' })
    await page.getByRole('button', { name: /^🇭🇹 \+509 34 56 7890/ }).click()
    await expect(page.getByLabel('Phone Number')).toHaveValue('34 56 7890')

    const stored = await page.evaluate(() => JSON.parse(localStorage.getItem('textAnyone.recent') ?? '[]'))
    expect(stored[0].e164).toBe('+50934567890')
  })

  test('recommends the other tools at the bottom', async ({ page }) => {
    const more = page.getByRole('region', { name: 'More free tools' })
    await expect(more.getByRole('link', { name: /Is It Down\?/ })).toHaveAttribute('href', '/is-it-down')
    await expect(more.getByRole('link', { name: /QR Code Generator/ })).toHaveAttribute('href', '/qr')
    await expect(more.getByRole('link', { name: /^Thumbnail/ })).toHaveAttribute('href', '/thumbnail')
    await expect(more.getByRole('link', { name: /Password Generator/ })).toHaveAttribute('href', '/password-generator')
    await expect(more.getByRole('link', { name: /What's My IP/ })).toHaveAttribute('href', '/my-ip')
    await expect(more.getByRole('link', { name: /Image Compressor/ })).toHaveAttribute('href', '/image-compressor')
    await expect(more.getByRole('link', { name: /Link Preview Checker/ })).toHaveAttribute('href', '/link-preview')
    await expect(more.getByRole('link', { name: /Word Counter/ })).toHaveAttribute('href', '/word-counter')
    await expect(more.getByRole('link', { name: /Proofreader/ })).toHaveAttribute('href', '/proofreader')
    await expect(more.getByRole('link', { name: /Text Anyone/ })).toHaveCount(0)
  })
})
