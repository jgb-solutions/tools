import { expect, open, test } from './fixtures'

// The Thumbnail tool beyond YouTube (youtube.spec.ts covers YouTube). CI never calls the video
// sites: the server lookup itself is covered by unit tests and scripts/thumbnail-live.ts.

test.describe('Thumbnail', () => {
  test('pasting a link picks its site', async ({ page }) => {
    await open(page, '/thumbnail')
    await expect(page.getByRole('button', { name: 'Site: YouTube' })).toBeVisible()
    // Keep the lookup off the network: the server function call fails, as if the site were down.
    await page.route('**/_serverFn/**', (route) => (route.request().method() === 'POST' ? route.abort() : route.continue()))

    await page.getByLabel('YouTube link').fill('https://vimeo.com/76979871')
    await expect(page.getByRole('button', { name: 'Site: Vimeo' })).toBeVisible()
    await expect(page.getByLabel('Vimeo link')).toHaveValue('https://vimeo.com/76979871')
    await expect(page.getByRole('alert')).toContainText('Couldn’t fetch this one. Try again later.')
    // A failed lookup is not remembered.
    await expect(page.getByRole('complementary', { name: 'Recent thumbnails' }).getByRole('listitem')).toHaveCount(0)
  })

  test('picking a site changes the hint and the example', async ({ page }) => {
    await open(page, '/thumbnail')
    const picker = page.getByRole('button', { name: 'Site: YouTube' })
    await expect(picker).toHaveCSS('cursor', 'pointer')
    await picker.click()
    const tiktok = page.getByRole('listbox', { name: 'Site' }).getByRole('option', { name: 'TikTok' })
    await expect(tiktok).toHaveCSS('cursor', 'pointer')
    await tiktok.click()
    await expect(page.getByText('Works with full video links and vm.tiktok.com or tiktok.com/t short links.')).toBeVisible()

    await page.route('**/_serverFn/**', (route) => (route.request().method() === 'POST' ? route.abort() : route.continue()))
    await page.getByRole('button', { name: 'Try an example' }).click()
    await expect(page.getByLabel('TikTok link')).toHaveValue(/^https:\/\/www\.tiktok\.com\//)
    await expect(page.getByRole('button', { name: 'Try an example' })).toHaveCount(0)
  })

  test('a site page opens with its site picked, its own heading and links to the others', async ({ page }) => {
    await open(page, '/thumbnail/tiktok')
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('TikTok Thumbnail Downloader')
    await expect(page.getByRole('button', { name: 'Site: TikTok' })).toBeVisible()
    await expect(page.getByLabel('TikTok link')).toBeVisible()

    const sites = page.getByRole('navigation', { name: 'Thumbnail downloader by site' })
    await expect(sites.getByRole('link', { name: /TikTok/ })).toHaveAttribute('aria-current', 'page')
    await sites.getByRole('link', { name: /Vimeo/ }).click()
    await expect(page).toHaveURL(/\/thumbnail\/vimeo$/)
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Vimeo Thumbnail Downloader')
    await expect(page.getByRole('button', { name: 'Site: Vimeo' })).toBeVisible()
  })

  test('an unknown site page is a 404', async ({ page }) => {
    const res = await page.goto('/thumbnail/myspace')
    expect(res?.status()).toBe(404)
  })
})
