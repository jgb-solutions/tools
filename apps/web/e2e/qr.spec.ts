import { expect, open, test } from './fixtures'

async function readDownload(download: import('@playwright/test').Download) {
  const chunks = await (await download.createReadStream()).toArray()
  return Buffer.concat(chunks)
}

test.describe('QR Code Generator', () => {
  test.beforeEach(async ({ page }) => {
    await open(page, '/qr')
  })

  test('makes a link QR code and downloads it as PNG and SVG', async ({ page }) => {
    await page.getByLabel('Link', { exact: true }).fill('tools.jgb.solutions')
    await expect(page.getByRole('img', { name: 'QR code preview' })).toBeVisible()

    const [png] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: 'PNG' }).click()])
    expect(png.suggestedFilename()).toBe('qr-url.png')
    expect((await readDownload(png)).subarray(0, 8).toString('hex')).toBe('89504e470d0a1a0a') // PNG signature

    const [svg] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: 'SVG' }).click()])
    expect(svg.suggestedFilename()).toBe('qr-url.svg')
    expect((await readDownload(svg)).toString()).toContain('<svg')
  })

  test('explains invalid input instead of drawing a code', async ({ page }) => {
    await page.getByLabel('Link', { exact: true }).fill('javascript:alert(1)')
    await expect(page.getByText('Use an http or https link.')).toBeVisible()
    await expect(page.getByRole('img', { name: 'QR code preview' })).toHaveCount(0)
    await expect(page.getByRole('button', { name: 'PNG' })).toBeDisabled()
  })

  test('Wi-Fi needs a password unless the network is open', async ({ page }) => {
    await page.getByRole('tab', { name: 'Wi-Fi' }).click()
    await page.getByLabel('Network name').fill('Cafe')
    await expect(page.getByText('Enter the password, or choose “No password”.')).toBeVisible()
    await page.getByLabel('Password', { exact: true }).fill('s3cret;pass')
    await expect(page.getByRole('img', { name: 'QR code preview' })).toBeVisible()
    await page.getByLabel('Security').selectOption('nopass')
    await expect(page.getByLabel('Password', { exact: true })).toHaveCount(0)
    await expect(page.getByRole('img', { name: 'QR code preview' })).toBeVisible()
  })

  test('warns about low-contrast colors', async ({ page }) => {
    await page.getByLabel('Link', { exact: true }).fill('example.com')
    await page.getByText('Colors, size & error correction').click()
    await page.getByLabel('Code color').fill('#cccccc')
    await expect(page.getByRole('status').filter({ hasText: 'Low contrast' })).toBeVisible()
    await page.getByLabel('Code color').fill('#000000')
    await expect(page.getByText('Low contrast')).toHaveCount(0)
  })

  test('puts a logo in the middle, with the highest error correction, in the preview and downloads', async ({ page }) => {
    await page.getByLabel('Link', { exact: true }).fill('tools.jgb.solutions')
    // A 1×1 PNG, picked like a file from the computer (it never leaves the browser).
    const logo = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==', 'base64')
    await page.getByLabel('Logo image').setInputFiles({ name: 'logo.png', mimeType: 'image/png', buffer: logo })
    await expect(page.getByRole('img', { name: 'Your logo' })).toBeVisible()
    await expect(page.getByRole('img', { name: 'QR code preview' })).toHaveAttribute('src', /%3Cimage%20href%3D%22data%3Aimage%2Fpng/)

    await page.getByText('Colors, size & error correction').click()
    await expect(page.getByRole('radio', { name: /Max/ })).toBeChecked()
    await expect(page.getByRole('radio', { name: /Low/ })).toBeDisabled()

    const [svg] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: 'SVG' }).click()])
    expect((await readDownload(svg)).toString()).toContain('<image href="data:image/png;base64,')
    const [png] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: 'PNG' }).click()])
    expect((await readDownload(png)).subarray(0, 8).toString('hex')).toBe('89504e470d0a1a0a')

    await page.getByRole('button', { name: 'Remove logo' }).click()
    await expect(page.getByRole('radio', { name: /Low/ })).toBeEnabled()
  })

  test('Text Anyone hands a chat over to the QR generator', async ({ page }) => {
    await open(page, '/text')
    await page.getByLabel('Phone Number').fill('+509 3456 7890')
    await page.getByLabel(/Message/).fill('Hi from the flyer')
    await page.getByRole('link', { name: 'QR code for this chat' }).click()

    await expect(page).toHaveURL(/\/qr\?type=whatsapp/)
    await expect(page.getByRole('tab', { name: 'WhatsApp' })).toHaveAttribute('aria-selected', 'true')
    await expect(page.getByLabel('Phone number')).toHaveValue('+50934567890')
    await expect(page.getByLabel(/Message/)).toHaveValue('Hi from the flyer')
    await expect(page.getByRole('img', { name: 'QR code preview' })).toBeVisible()
  })

  test('works on phones without horizontal scrolling @mobile', async ({ page }) => {
    await page.getByLabel('Link', { exact: true }).fill('example.com')
    await expect(page.getByRole('img', { name: 'QR code preview' })).toBeVisible()
    expect(await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth)).toBe(false)
  })
})
