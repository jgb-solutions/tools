import { createRpcClient, ORPCError, rateLimitedFor } from '@jgb/core/rpc/client'
import { BASE_URL, TARGET_URL } from './env'
import { expect, test } from './fixtures'

/**
 * The RPC API (/api/rpc) the mobile app calls, through the same typed client the app uses. The
 * website's server functions call the same procedures in-process: same logic, limits and counting.
 */
let n = 0
/** A client with its own fake IP, so per-IP rate limits never leak between tests. */
const client = (ip = `198.51.100.${(++n % 250) + 1}`) => createRpcClient({ origin: BASE_URL, headers: { 'x-forwarded-for': ip } })

/** The error a call failed with (the test fails if it succeeded). */
async function failure(call: Promise<unknown>): Promise<ORPCError<string, unknown>> {
  try {
    await call
  } catch (error) {
    if (error instanceof ORPCError) return error
    throw error
  }
  throw new Error('Expected the call to fail.')
}

test.describe('RPC API', () => {
  test('isItDown.check reports up, down and blocked hosts, and rejects bad input', async () => {
    const rpc = client()
    expect(await rpc.isItDown.check({ url: `${TARGET_URL}/ok` })).toMatchObject({ status: 'up', httpStatus: 200 })
    expect(await rpc.isItDown.check({ url: `${TARGET_URL}/error` })).toMatchObject({ status: 'down', httpStatus: 503 })
    expect(await rpc.isItDown.check({ url: 'http://10.0.0.1/' })).toMatchObject({
      status: 'unreachable',
      error: 'That address is not publicly reachable.',
    })
    expect((await failure(rpc.isItDown.check({ url: '' }))).code).toBe('BAD_REQUEST')
  })

  test('linkPreview.check returns tags, image and issues', async () => {
    const { result, recent } = await client().linkPreview.check({ url: `${TARGET_URL}/og` })
    expect(result).toMatchObject({ status: 'ok', verdict: 'ok', meta: { og: { title: 'Target & Friends' } } })
    expect(result.status === 'ok' && result.image).toMatchObject({ ok: true, width: 1200, height: 630 })
    expect(recent).toBeNull() // not remembered unless asked (the app keeps its own history)
  })

  // CI never calls the video sites (scripts/thumbnail-live.ts checks them for real): these cover
  // the checks that run before any outside request.
  test('thumbnail.lookup says when a link is not from a supported site, and rejects bad input', async () => {
    const rpc = client()
    expect(await rpc.thumbnail.lookup({ url: 'https://www.twitch.tv/videos/1' })).toEqual({ status: 'unsupported' })
    expect(await rpc.thumbnail.lookup({ url: 'http://169.254.169.254/latest/meta-data' })).toEqual({ status: 'unsupported' })
    expect(await rpc.thumbnail.lookup({ url: `${TARGET_URL}/og` })).toEqual({ status: 'unsupported' })
    expect((await failure(rpc.thumbnail.lookup({ url: '' }))).code).toBe('BAD_REQUEST')
  })

  test("thumbnail.image only downloads from the video sites' image hosts", async () => {
    const rpc = client()
    for (const url of [
      `${TARGET_URL}/og.png`,
      'https://169.254.169.254/x.jpg',
      'http://i.ytimg.com/vi/x/hqdefault.jpg',
      'https://i.ytimg.com.evil.test/x.jpg',
    ]) {
      const error = await failure(rpc.thumbnail.image({ url, name: 'x' }))
      expect(error.code).toBe('BAD_REQUEST')
      expect(error.message).toBe('That is not an image address we can download.')
    }
  })

  test('myIp.get returns the caller IP and location', async () => {
    expect(await client('203.0.113.9').myIp.get()).toMatchObject({ ip: '203.0.113.9', version: 4, country: 'HT', city: 'Port-au-Prince' })
  })

  test('usage.track accepts known events only', async () => {
    const rpc = client()
    await rpc.usage.track({ tool: 'password', event: 'copy', dimension: 'passphrase' })
    expect((await failure(rpc.usage.track({ tool: 'password', event: 'hack', dimension: '' }))).code).toBe('BAD_REQUEST')
  })

  test('errors.report takes scrubbed reports (1 to 10 per call) and rejects anything else', async () => {
    const rpc = client()
    const report = {
      source: 'app',
      name: 'TypeError',
      message: 'x is undefined',
      stack: null,
      path: null,
      release: '1.0.0',
      platform: 'ios 18',
    } as const
    await rpc.errors.report([report])
    expect((await failure(rpc.errors.report([]))).code).toBe('BAD_REQUEST')
    expect((await failure(rpc.errors.report(Array.from({ length: 11 }, () => report)))).code).toBe('BAD_REQUEST')
    expect((await failure(rpc.errors.report([{ ...report, message: 'x'.repeat(501) }]))).code).toBe('BAD_REQUEST')
  })

  test('push.register and push.unregister take an Expo token, and reject anything else', async () => {
    const rpc = client()
    const token = 'ExponentPushToken[e2e-abcdefghijklmnop]'
    expect(await rpc.push.register({ token, locale: 'fr', platform: 'android' })).toBeUndefined()
    expect(await rpc.push.register({ token, locale: 'es', platform: 'android' })).toBeUndefined() // a language change updates it
    expect(await rpc.push.unregister({ token })).toBeUndefined()
    expect(await rpc.push.unregister({ token })).toBeUndefined() // already gone: still fine
    expect((await failure(rpc.push.register({ token: 'not-a-token', locale: 'en', platform: 'android' }))).code).toBe('BAD_REQUEST')
    // @ts-expect-error: only the app's four languages
    expect((await failure(rpc.push.register({ token, locale: 'de', platform: 'ios' }))).code).toBe('BAD_REQUEST')
  })

  test('isItDown.check is rate limited per IP, with a typed error and Retry-After headers', async ({ playwright }, testInfo) => {
    // The limit is a fixed per-minute window: 21 calls that straddle a minute boundary land in two
    // windows and none is refused. Start early in a minute, and give each retry its own IP so it
    // doesn't inherit the counts of the attempt before it.
    test.setTimeout(60_000)
    const seconds = new Date().getUTCSeconds()
    if (seconds >= 45) await new Promise((resolve) => setTimeout(resolve, (61 - seconds) * 1000))
    const ip = `198.19.9.${9 + testInfo.retry}`
    const rpc = client(ip)
    for (let i = 0; i < 20; i++) await rpc.isItDown.check({ url: `${TARGET_URL}/ok` })
    const limited = await failure(rpc.isItDown.check({ url: `${TARGET_URL}/ok` }))
    expect(limited.code).toBe('TOO_MANY_REQUESTS')
    expect(rateLimitedFor(limited)).toBeGreaterThan(0)

    const ctx = await playwright.request.newContext({ extraHTTPHeaders: { 'x-forwarded-for': ip } })
    const res = await ctx.post('/api/rpc/isItDown/check', { data: { json: { url: `${TARGET_URL}/ok` } } })
    expect(res.status()).toBe(429)
    expect(Number(res.headers()['retry-after'])).toBeGreaterThan(0)
    expect(res.headers()['ratelimit-limit']).toBeTruthy()
    await ctx.dispose()
  })

  test('admin procedures are not served over HTTP', async ({ request }) => {
    // Website-only: the admin server functions call them in-process.
    const res = await request.post('/api/rpc/admin/overview', { data: { json: { days: 30 } } })
    expect(res.status()).toBe(404)
  })

  test('no server code reaches the browser bundle', async ({ request }) => {
    // Every script the home page loads up front.
    const html = await (await request.get('/')).text()
    const scripts = [...html.matchAll(/(?:src|href)="(\/assets\/[^"]+\.js)"/g)].map((m) => m[1])
    expect(scripts.length).toBeGreaterThan(0)
    for (const path of scripts) {
      const js = await (await request.get(path)).text()
      for (const marker of ['drizzle', 'rate_limits', 'createHmac', 'jgb_admin', 'selectDistinctOn'])
        expect(js, `${path}: ${marker}`).not.toContain(marker)
    }
  })

  test('browsers calling from another site are refused', async ({ request }) => {
    const res = await request.post('/api/rpc/myIp/get', { headers: { 'sec-fetch-site': 'cross-site' }, data: { json: null } })
    expect(res.status()).toBe(403)
  })
})
