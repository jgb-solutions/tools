import { createLocalJWKSet, createRemoteJWKSet, errors, jwtVerify, type JSONWebKeySet, type JWTVerifyGetKey } from 'jose'

/**
 * Cloudflare Access in front of the admin. Access signs in the admin
 * at the edge and sends a signed token with every request it lets through: the
 * `Cf-Access-Jwt-Assertion` header, and the `CF_Authorization` cookie it sets for the host. The server
 * checks that token itself, so a request that reached the origin some other way (a firewall mistake,
 * a misrouted hostname) still can't open the admin.
 *
 * Fails closed: no settings, no token, a bad signature, the wrong issuer or audience, or an expired
 * token all mean no access. The admin password and session stay as the inner lock.
 */

export type AccessSettings = {
  /** The Zero Trust team domain, e.g. `jgb.cloudflareaccess.com`. */
  teamDomain: string
  /** The Access application's audience (AUD) tag. */
  aud: string
  /** Signing keys; by default Access's public keys for the team, fetched and cached by jose. */
  keys?: JWTVerifyGetKey
}

export type AccessResult = { ok: true; email: string | null } | { ok: false; reason: AccessFailure }

export type AccessFailure = 'not-configured' | 'no-token' | 'bad-signature' | 'wrong-issuer' | 'wrong-audience' | 'expired' | 'invalid'

/** The token Access sent: its header first, then its cookie (server functions only carry the cookie). */
export function accessToken(headers: Headers): string | null {
  const header = headers.get('cf-access-jwt-assertion')
  if (header) return header
  const cookie = headers.get('cookie') ?? ''
  for (const part of cookie.split(';')) {
    const [name, ...rest] = part.trim().split('=')
    if (name === 'CF_Authorization' && rest.length) return rest.join('=') || null
  }
  return null
}

const TEAM_DOMAIN = /^[a-z0-9-]+\.cloudflareaccess\.com$/

/** Keys per team, made once: jose caches them and refreshes when a token names an unknown key. */
const remoteKeys = new Map<string, JWTVerifyGetKey>()

function keysFor(teamDomain: string): JWTVerifyGetKey {
  let keys = remoteKeys.get(teamDomain)
  if (!keys) {
    keys = createRemoteJWKSet(new URL(`https://${teamDomain}/cdn-cgi/access/certs`), { timeoutDuration: 5000 })
    remoteKeys.set(teamDomain, keys)
  }
  return keys
}

export async function verifyAccess(headers: Headers, settings: AccessSettings | null): Promise<AccessResult> {
  if (!settings?.aud || !settings.teamDomain || !TEAM_DOMAIN.test(settings.teamDomain)) return { ok: false, reason: 'not-configured' }
  const token = accessToken(headers)
  if (!token) return { ok: false, reason: 'no-token' }
  try {
    const { payload } = await jwtVerify(token, settings.keys ?? keysFor(settings.teamDomain), {
      issuer: `https://${settings.teamDomain}`,
      audience: settings.aud,
      algorithms: ['RS256'],
      // Access tokens always carry these; a token without them isn't one.
      requiredClaims: ['exp', 'iat', 'iss', 'aud'],
      clockTolerance: 30,
    })
    return { ok: true, email: typeof payload.email === 'string' ? payload.email : null }
  } catch (error) {
    return { ok: false, reason: failureOf(error) }
  }
}

function failureOf(error: unknown): AccessFailure {
  if (error instanceof errors.JWTExpired) return 'expired'
  if (error instanceof errors.JWTClaimValidationFailed) {
    if (error.claim === 'iss') return 'wrong-issuer'
    if (error.claim === 'aud') return 'wrong-audience'
    // nbf in the future, a missing required claim.
    return 'invalid'
  }
  if (error instanceof errors.JWSSignatureVerificationFailed || error instanceof errors.JWKSNoMatchingKey) return 'bad-signature'
  return 'invalid'
}

/**
 * Settings from the environment: ACCESS_TEAM_DOMAIN and ACCESS_AUD (not secrets; set in Dokploy).
 * The E2E server (and only it) may pass its own public keys in ACCESS_TEST_JWKS, so the tests sign
 * tokens with a throwaway key pair instead of reaching Cloudflare.
 */
export function accessSettingsFromEnv(env: Record<string, string | undefined>, testServer: boolean): AccessSettings | null {
  const teamDomain = env.ACCESS_TEAM_DOMAIN?.trim().toLowerCase()
  const aud = env.ACCESS_AUD?.trim()
  if (!teamDomain || !aud) return null
  const testKeys = testServer ? env.ACCESS_TEST_JWKS : undefined
  return { teamDomain, aud, ...(testKeys ? { keys: createLocalJWKSet(parseKeySet(testKeys)) } : {}) }
}

function parseKeySet(text: string): JSONWebKeySet {
  const value: unknown = JSON.parse(text)
  if (typeof value !== 'object' || value === null || !('keys' in value) || !Array.isArray(value.keys)) {
    throw new Error('ACCESS_TEST_JWKS must be a JSON Web Key Set')
  }
  return { keys: value.keys.filter((k): k is JSONWebKeySet['keys'][number] => typeof k === 'object' && k !== null) }
}
