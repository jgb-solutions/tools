import type { Page } from '@playwright/test'
import { BASE_URL } from './env'
import { expect, open, test } from './fixtures'

const HD = 'dQw4w9WgXcQ' // has every size
const OLD = 'jNQXAC9IVRw' // no maxres/sd thumbnail

const SIZES: Record<string, [number, number]> = {
  maxresdefault: [1280, 720],
  sddefault: [640, 480],
  hqdefault: [480, 360],
  mqdefault: [320, 180],
  default: [120, 90],
}

/** Stand-in for YouTube (no network in tests): thumbnails as sized SVGs + oEmbed titles. */
async function mockYouTube(page: Page) {
  await page.route('https://i.ytimg.com/vi/**', (route) => {
    const [, id, file] = new URL(route.request().url()).pathname.match(/^\/vi\/([^/]+)\/(\w+)\.jpg$/) ?? []
    const size = file as keyof typeof SIZES
    // Like YouTube: missing sizes are a 404 whose body is a 120×90 placeholder.
    const missing = id === OLD && (size === 'maxresdefault' || size === 'sddefault')
    const [w, h] = missing ? [120, 90] : SIZES[size]
    return route.fulfill({
      status: missing ? 404 : 200,
      contentType: 'image/svg+xml',
      headers: { 'access-control-allow-origin': '*' },
      body: `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}"><rect width="100%" height="100%" fill="${missing ? '#888' : '#c00'}"/></svg>`,
    })
  })
  await page.route('https://www.youtube.com/oembed**', (route) => {
    const url = new URL(route.request().url()).searchParams.get('url') ?? ''
    const title = url.includes(HD) ? 'Never Gonna Give You Up' : 'Me at the zoo'
    return route.fulfill({
      json: { title, author_name: url.includes(HD) ? 'Rick Astley' : 'jawed' },
      headers: { 'access-control-allow-origin': '*' },
    })
  })
}

// YouTube in the Thumbnail tool works exactly as the old YouTube Thumbnail Downloader did.
test.describe('Thumbnail: YouTube', () => {
  test.beforeEach(async ({ page }) => {
    await mockYouTube(page)
    await open(page, '/thumbnail/youtube')
  })

  test('a pasted link shows the video and every thumbnail size', async ({ page }) => {
    await page.getByLabel('YouTube link').fill(`https://youtu.be/${HD}?si=share`)
    await expect(page.getByRole('heading', { name: 'Never Gonna Give You Up' })).toBeVisible()
    await expect(page.getByText('Rick Astley').first()).toBeVisible()
    await expect(page).toHaveURL(new RegExp(`\\?v=${HD}$`))

    const sizes = page.getByRole('list', { name: 'Available sizes' }).getByRole('listitem')
    await expect(sizes).toHaveCount(5)
    await expect(sizes.first()).toContainText('1280 × 720')
    await expect(page.getByRole('button', { name: 'Download Full HD 1280×720' })).toBeEnabled()
  })

  test('hides sizes an older video does not have', async ({ page }) => {
    await page.getByLabel('YouTube link').fill(`https://www.youtube.com/watch?v=${OLD}`)
    await expect(page.getByRole('heading', { name: 'Me at the zoo' })).toBeVisible()
    const sizes = page.getByRole('list', { name: 'Available sizes' }).getByRole('listitem')
    await expect(sizes).toHaveCount(3)
    await expect(page.getByText('No Full HD thumbnail')).toBeVisible()
  })

  test('explains links it cannot read', async ({ page }) => {
    await page.getByLabel('YouTube link').fill('https://example.com/watch/1')
    await expect(page.getByText('Links like this aren’t supported yet.')).toBeVisible()
    await page.getByLabel('YouTube link').fill('hello there')
    await expect(page.getByText('That doesn’t look like a link.')).toBeVisible()
  })

  test('downloads the chosen size', async ({ page }) => {
    await page.getByLabel('YouTube link').fill(HD)
    const button = page.getByRole('button', { name: 'Download High 480×360' })
    await expect(button).toBeEnabled()
    const [download] = await Promise.all([page.waitForEvent('download'), button.click()])
    expect(download.suggestedFilename()).toBe(`youtube-${HD}-480x360.jpg`)
  })

  test('recent thumbnails are saved for this browser and reopen with one click', async ({ page }) => {
    await page.getByLabel('YouTube link').fill(HD)
    const recent = page.getByRole('complementary', { name: 'Recent thumbnails' })
    await expect(recent.getByRole('button', { name: /Never Gonna Give You Up/ })).toBeVisible()
    await page.getByLabel('YouTube link').fill(OLD)
    await expect(recent.getByRole('button', { name: /Me at the zoo/ })).toBeVisible()

    // Saved server-side (anonymous device cookie), so it survives a reload — newest first.
    await open(page, '/thumbnail/youtube')
    const items = recent.getByRole('listitem')
    await expect(items).toHaveCount(2)
    await expect(items.first()).toContainText('Me at the zoo')

    await recent.getByRole('button', { name: /Never Gonna Give You Up/ }).click()
    await expect(page.getByRole('heading', { name: 'Never Gonna Give You Up' })).toBeVisible()

    await recent.getByRole('button', { name: 'Clear' }).click()
    await expect(items).toHaveCount(0)
    await open(page, '/thumbnail/youtube')
    await expect(recent.getByRole('listitem')).toHaveCount(0)
  })

  test("Recent lists lookups from every site, with each site's icon, and reopens them", async ({ page }) => {
    await page.getByLabel('YouTube link').fill(HD)
    const recent = page.getByRole('complementary', { name: 'Recent thumbnails' })
    await expect(recent.getByRole('listitem')).toHaveCount(1)
    // Other sites' lookups call the site itself (never in CI), so save them the way a lookup does,
    // through the RPC API with this browser's device cookie.
    for (const [link, title] of [
      ['https://vimeo.com/76979871?share=copy', 'A Vimeo clip'],
      ['https://bsky.app/profile/bsky.app/post/3l6oveex3ii2l', null],
    ] as const) {
      const res = await page.request.post(`${BASE_URL}/api/rpc/thumbnail/recent/save`, { data: { json: { link, title, author: null } } })
      expect(res.ok()).toBe(true)
    }

    await open(page, '/thumbnail')
    const items = recent.getByRole('listitem')
    await expect(items).toHaveCount(3)
    await expect(items.nth(0)).toContainText('Bluesky post')
    await expect(items.nth(0).getByRole('img', { name: 'Bluesky' })).toBeVisible()
    await expect(items.nth(1)).toContainText('A Vimeo clip')
    await expect(items.nth(2)).toContainText('Never Gonna Give You Up')

    // Reopening runs the normal lookup (kept off the network here).
    await page.route('**/_serverFn/**', (route) => (route.request().method() === 'POST' ? route.abort() : route.continue()))
    await recent.getByRole('button', { name: /A Vimeo clip/ }).click()
    await expect(page.getByRole('button', { name: 'Site: Vimeo' })).toBeVisible()
    await expect(page.getByLabel('Vimeo link')).toHaveValue('https://vimeo.com/76979871')
    await expect(recent.getByRole('button', { name: /A Vimeo clip/ })).toHaveAttribute('aria-current', 'true')
  })

  test('shared ?v= links open straight to the video, on the YouTube page and on /thumbnail', async ({ page }) => {
    await open(page, `/thumbnail/youtube?v=${HD}`)
    await expect(page.getByRole('heading', { name: 'Never Gonna Give You Up' })).toBeVisible()
    await open(page, `/thumbnail?v=${OLD}`)
    await expect(page.getByRole('heading', { name: 'Me at the zoo' })).toBeVisible()
  })

  test('the old /youtube-thumbnail address moved for good, shared videos included', async ({ request }) => {
    for (const [from, to] of [
      ['/youtube-thumbnail', '/thumbnail/youtube'],
      [`/youtube-thumbnail?v=${HD}`, `/thumbnail/youtube?v=${HD}`],
      ['/fr/youtube-thumbnail', '/fr/thumbnail/youtube'],
      ['/es/youtube-thumbnail', '/es/thumbnail/youtube'],
    ]) {
      const res = await request.get(`${BASE_URL}${from}`, { maxRedirects: 0 })
      expect(res.status(), from).toBe(301)
      const location = new URL(res.headers().location ?? '', BASE_URL)
      expect(location.host, from).toBe(new URL(BASE_URL).host)
      expect(location.pathname + location.search, from).toBe(to)
    }
  })

  test('recent thumbnails sit beside the tool on desktop, below on phones @mobile', async ({ page }) => {
    await page.getByLabel('YouTube link').fill(HD)
    const recent = page.getByRole('complementary', { name: 'Recent thumbnails' })
    await expect(recent.getByRole('listitem')).toHaveCount(1)
    const tool = await page.getByRole('region', { name: 'Thumbnail' }).boundingBox()
    const side = await recent.boundingBox()
    expect(side!.y).toBeGreaterThan(tool!.y + tool!.height - 1)
    expect(await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth)).toBe(false)
  })
})
