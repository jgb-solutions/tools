import QRCode from 'qrcode'
import { expect, open, test } from './fixtures'

/** A QR code holding `text`, as a PNG file the test picks like a photo from the computer. */
async function qrFile(text: string, name = 'code.png') {
  return { name, mimeType: 'image/png', buffer: await QRCode.toBuffer(text, { width: 400, margin: 4 }) }
}

async function openScan(page: import('@playwright/test').Page) {
  await open(page, '/qr')
  await page.getByRole('tab', { name: 'Scan' }).click()
}

const result = (page: import('@playwright/test').Page) => page.getByRole('region', { name: 'What the QR code contains' })

test.describe('QR Code Scanner', () => {
  test('reads a link from an image and opens it only when tapped', async ({ page }) => {
    await openScan(page)
    await page.getByLabel('Image with a QR code').setInputFiles(await qrFile('https://tools.jgb.solutions/password-generator'))
    await expect(result(page).getByText('https://tools.jgb.solutions/password-generator')).toBeVisible()
    await expect(result(page).getByText('Goes to')).toContainText('tools.jgb.solutions')
    // Nothing opened on its own: still here, no new tab.
    expect(page.context().pages()).toHaveLength(1)
    await expect(page).toHaveURL(/\/qr#scan$/)
    const link = result(page).getByRole('link', { name: 'Open link' })
    await expect(link).toHaveAttribute('href', 'https://tools.jgb.solutions/password-generator')
    await expect(link).toHaveAttribute('rel', /noopener/)
  })

  test('warns about insecure and look-alike links', async ({ page }) => {
    await openScan(page)
    await page.getByLabel('Image with a QR code').setInputFiles(await qrFile('http://xn--pple-43d.com/login'))
    await expect(result(page).getByText('isn’t secure')).toBeVisible()
    await expect(result(page).getByText('look-alike letters')).toBeVisible()
  })

  test('shows a Wi-Fi password hidden, with a copy button', async ({ page }) => {
    await openScan(page)
    await page.getByLabel('Image with a QR code').setInputFiles(await qrFile('WIFI:T:WPA;S:Cafe\\;Bar;P:s3cret;;'))
    await expect(result(page).getByText('Wi-Fi network')).toBeVisible()
    await expect(result(page).getByText('Cafe;Bar')).toBeVisible()
    await expect(result(page).getByText('s3cret')).toHaveCount(0)
    await result(page).getByRole('button', { name: 'Show password' }).click()
    await expect(result(page).getByText('s3cret', { exact: true })).toBeVisible()
    await expect(result(page).getByRole('button', { name: 'Copy password' })).toBeVisible()
  })

  test('never turns a javascript: code into a link', async ({ page }) => {
    await openScan(page)
    await page.getByLabel('Image with a QR code').setInputFiles(await qrFile('javascript:alert(document.cookie)'))
    await expect(result(page).getByText('“javascript:” link')).toBeVisible()
    await expect(result(page).getByText('javascript:alert(document.cookie)')).toBeVisible()
    await expect(result(page).getByRole('link')).toHaveCount(0)
  })

  test('explains when an image has no QR code', async ({ page }) => {
    await openScan(page)
    // A 1×1 PNG.
    const blank = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==', 'base64')
    await page.getByLabel('Image with a QR code').setInputFiles({ name: 'blank.png', mimeType: 'image/png', buffer: blank })
    await expect(page.getByRole('alert')).toContainText('No QR code found')
  })
})

test.describe('QR Code Scanner: camera policy', () => {
  test('only the QR page may use the camera, and no page gets a looser CSP', async ({ request }) => {
    const qr = await request.get('/qr')
    expect(qr.headers()['permissions-policy']).toContain('camera=(self)')
    const policies: string[] = []
    for (const path of ['/', '/password-generator', '/qr']) {
      const res = await request.get(path)
      if (path !== '/qr') expect(res.headers()['permissions-policy']).toContain('camera=()')
      const csp = res.headers()['content-security-policy'] ?? ''
      expect(csp).not.toContain('wasm-unsafe-eval')
      policies.push(csp.replace(/'nonce-[^']+'/, "'nonce'"))
    }
    // The QR page carries exactly the same CSP as every other page.
    expect(new Set(policies).size).toBe(1)
  })
})
