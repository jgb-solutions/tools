import { beforeAll, describe, expect, test } from 'bun:test'
import { createLocalJWKSet, exportJWK, generateKeyPair, SignJWT, type CryptoKey, type JWTVerifyGetKey } from 'jose'
import { accessSettingsFromEnv, accessToken, verifyAccess, type AccessSettings } from './access'

const TEAM = 'jgb-test.cloudflareaccess.com'
const AUD = 'test-aud-tag'

let signingKey: CryptoKey
let otherKey: CryptoKey
let keys: JWTVerifyGetKey
let publicJwks: string

beforeAll(async () => {
  const pair = await generateKeyPair('RS256')
  signingKey = pair.privateKey
  otherKey = (await generateKeyPair('RS256')).privateKey
  const jwk = { ...(await exportJWK(pair.publicKey)), kid: 'k1', alg: 'RS256' }
  publicJwks = JSON.stringify({ keys: [jwk] })
  keys = createLocalJWKSet({ keys: [jwk] })
})

const settings = (): AccessSettings => ({ teamDomain: TEAM, aud: AUD, keys })

async function token(opts: { key?: CryptoKey; iss?: string; aud?: string; exp?: string | number; nbf?: string | number } = {}) {
  const jwt = new SignJWT({ email: 'owner@example.com' })
    .setProtectedHeader({ alg: 'RS256', kid: 'k1' })
    .setIssuer(opts.iss ?? `https://${TEAM}`)
    .setAudience(opts.aud ?? AUD)
    .setIssuedAt()
    .setExpirationTime(opts.exp ?? '10m')
  if (opts.nbf !== undefined) jwt.setNotBefore(opts.nbf)
  return jwt.sign(opts.key ?? signingKey)
}

const withHeader = (jwt: string) => new Headers({ 'cf-access-jwt-assertion': jwt })

describe('verifyAccess', () => {
  test('a valid token from the header passes, with its email', async () => {
    expect(await verifyAccess(withHeader(await token()), settings())).toEqual({ ok: true, email: 'owner@example.com' })
  })

  test('a valid token from the CF_Authorization cookie passes (server function calls)', async () => {
    const headers = new Headers({ cookie: `other=1; CF_Authorization=${await token()}; jgb_admin=x` })
    expect((await verifyAccess(headers, settings())).ok).toBe(true)
  })

  test('no token', async () => {
    expect(await verifyAccess(new Headers(), settings())).toEqual({ ok: false, reason: 'no-token' })
  })

  test('signed by another key', async () => {
    expect(await verifyAccess(withHeader(await token({ key: otherKey })), settings())).toEqual({ ok: false, reason: 'bad-signature' })
  })

  test('a tampered token', async () => {
    const [h, , s] = (await token()).split('.')
    const forged = Buffer.from(JSON.stringify({ email: 'x@example.com', iss: `https://${TEAM}`, aud: AUD })).toString('base64url')
    expect(await verifyAccess(withHeader(`${h}.${forged}.${s}`), settings())).toEqual({ ok: false, reason: 'bad-signature' })
  })

  test('wrong issuer', async () => {
    const jwt = await token({ iss: 'https://evil.cloudflareaccess.com' })
    expect(await verifyAccess(withHeader(jwt), settings())).toEqual({ ok: false, reason: 'wrong-issuer' })
  })

  test('wrong audience', async () => {
    expect(await verifyAccess(withHeader(await token({ aud: 'another-app' })), settings())).toEqual({ ok: false, reason: 'wrong-audience' })
  })

  test('expired, beyond the 30 s clock tolerance', async () => {
    const past = Math.floor(Date.now() / 1000) - 120
    expect(await verifyAccess(withHeader(await token({ exp: past })), settings())).toEqual({ ok: false, reason: 'expired' })
  })

  test('not valid yet', async () => {
    const later = Math.floor(Date.now() / 1000) + 600
    expect(await verifyAccess(withHeader(await token({ nbf: later, exp: later + 600 })), settings())).toEqual({
      ok: false,
      reason: 'invalid',
    })
  })

  test('garbage', async () => {
    expect(await verifyAccess(withHeader('not.a.jwt'), settings())).toEqual({ ok: false, reason: 'invalid' })
  })

  test('fails closed without settings, or with a team domain that is not Access', async () => {
    const jwt = await token()
    expect(await verifyAccess(withHeader(jwt), null)).toEqual({ ok: false, reason: 'not-configured' })
    expect(await verifyAccess(withHeader(jwt), { ...settings(), aud: '' })).toEqual({ ok: false, reason: 'not-configured' })
    expect(await verifyAccess(withHeader(jwt), { ...settings(), teamDomain: 'evil.example.com' })).toEqual({
      ok: false,
      reason: 'not-configured',
    })
  })
})

describe('accessToken', () => {
  test('prefers the header over the cookie', () => {
    expect(accessToken(new Headers({ 'cf-access-jwt-assertion': 'a', cookie: 'CF_Authorization=b' }))).toBe('a')
  })
  test('ignores cookies with a similar name', () => {
    expect(accessToken(new Headers({ cookie: 'XCF_Authorization=b; CF_Authorization_old=c' }))).toBeNull()
  })
})

describe('accessSettingsFromEnv', () => {
  test('null without both values', () => {
    expect(accessSettingsFromEnv({ ACCESS_TEAM_DOMAIN: TEAM }, false)).toBeNull()
    expect(accessSettingsFromEnv({ ACCESS_AUD: AUD }, false)).toBeNull()
  })

  test('test keys are used only on the test server', async () => {
    const env = { ACCESS_TEAM_DOMAIN: TEAM, ACCESS_AUD: AUD, ACCESS_TEST_JWKS: publicJwks }
    expect(accessSettingsFromEnv(env, false)?.keys).toBeUndefined()
    const onTest = accessSettingsFromEnv(env, true)
    expect(await verifyAccess(withHeader(await token()), onTest)).toEqual({ ok: true, email: 'owner@example.com' })
  })
})
