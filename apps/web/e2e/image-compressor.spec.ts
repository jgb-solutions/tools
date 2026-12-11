import { expect, open, test } from './fixtures'

/** Make test images in the page itself (a noisy JPEG and a PNG) so no fixture files are needed. */
async function makeImages(page: import('@playwright/test').Page) {
  return page.evaluate(async () => {
    const c = document.createElement('canvas')
    c.width = 2400
    c.height = 1600
    const ctx = c.getContext('2d')!
    let seed = 7
    const rand = () => (seed = (seed * 1664525 + 1013904223) % 2 ** 32) / 2 ** 32
    for (let i = 0; i < 3000; i++) {
      ctx.fillStyle = `hsl(${rand() * 360},70%,50%)`
      ctx.fillRect(rand() * 2400, rand() * 1600, 60, 60)
    }
    // Base64, not a number array: a multi-megabyte array takes CI runners many seconds to pass back.
    const encode = (type: string, q?: number) =>
      new Promise<string>((resolve) =>
        c.toBlob(
          (b) => {
            const reader = new FileReader()
            reader.onload = () => resolve((reader.result as string).split(',')[1]!)
            reader.readAsDataURL(b!)
          },
          type,
          q,
        ),
      )
    return { jpeg: await encode('image/jpeg', 0.98), png: await encode('image/png') }
  })
}

test.describe('Image Compressor', () => {
  test.beforeEach(async ({ page }) => {
    await open(page, '/image-compressor')
  })

  test('compresses, resizes and downloads images one by one or as a ZIP', async ({ page }) => {
    // Real encoding of a 2400×1600 photo, several times over: slow on shared CI runners.
    test.slow()
    const { jpeg, png } = await makeImages(page)
    await page.getByLabel('Choose images').setInputFiles([
      { name: 'holiday.jpg', mimeType: 'image/jpeg', buffer: Buffer.from(jpeg, 'base64') },
      { name: 'chart.png', mimeType: 'image/png', buffer: Buffer.from(png, 'base64') },
    ])

    const list = page.getByRole('list', { name: 'Images' })
    await expect(list.getByRole('listitem')).toHaveCount(2)
    const photo = list.getByRole('listitem').filter({ hasText: 'holiday.jpg' })
    await expect(photo).toContainText('2400×1600') // under the default 2560 px limit, so not resized
    await expect(photo).toContainText(/-\d+%/)

    // Settings apply to every image.
    await page.getByLabel('Max size').selectOption('800')
    await page.getByLabel('Output format').selectOption('webp')
    await expect(list.getByText('holiday.webp')).toBeVisible()
    await expect(list.getByRole('listitem').filter({ hasText: 'holiday.webp' })).toContainText('800×533')
    await expect(list.getByText('chart.webp')).toBeVisible()

    const [one] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: 'Download holiday.webp' }).click()])
    expect(one.suggestedFilename()).toBe('holiday.webp')

    const [zip] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: 'Download all (ZIP)' }).click()])
    expect(zip.suggestedFilename()).toBe('compressed-images.zip')
    const bytes = Buffer.concat(await (await zip.createReadStream()).toArray())
    expect(bytes.subarray(0, 2).toString()).toBe('PK')
    expect(bytes.includes(Buffer.from('holiday.webp'))).toBe(true)
    expect(bytes.includes(Buffer.from('chart.webp'))).toBe(true)

    await page.getByRole('button', { name: 'Remove chart.png' }).click()
    await expect(list.getByRole('listitem')).toHaveCount(1)
    await page.getByRole('button', { name: 'Clear' }).click()
    await expect(list).toHaveCount(0)
  })

  test('skips files that are not images and explains unreadable ones', async ({ page }) => {
    await page.getByLabel('Choose images').setInputFiles([
      { name: 'notes.txt', mimeType: 'text/plain', buffer: Buffer.from('hello') },
      { name: 'broken.jpg', mimeType: 'image/jpeg', buffer: Buffer.from('not really a jpeg') },
    ])
    await expect(page.getByText('1 file skipped')).toBeVisible()
    await expect(page.getByText(/could not be read by your browser/)).toBeVisible()
  })

  test('PNG output is lossless, so quality is disabled', async ({ page }) => {
    await page.getByLabel('Output format').selectOption('png')
    await expect(page.getByLabel(/Quality/)).toBeDisabled()
    await expect(page.getByText('Quality: lossless')).toBeVisible()
  })
})
