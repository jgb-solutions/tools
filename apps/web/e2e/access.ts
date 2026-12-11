import { generateKeyPairSync } from 'node:crypto'
import { importJWK, SignJWT, type JWK } from 'jose'

/**
 * Cloudflare Access in the E2E runs (src/server/access.ts). Each run makes a throwaway key pair when
 * playwright.config.ts loads: the E2E build trusts only its public key (ACCESS_TEST_JWKS, a var of the
 * E2E Worker only, honoured only on the test server; vite.config.ts), and every test sends a token
 * signed with the private one, as Access would. No key is ever committed.
 */
export const E2E_ACCESS = { teamDomain: 'jgb-e2e.cloudflareaccess.com', aud: 'e2e-access-aud' }
const PRIVATE_ENV = 'E2E_ACCESS_PRIVATE_JWK'

/**
 * The E2E Worker's Access vars. Called first in playwright.config.ts (it makes the key pair), then by
 * vite.config.ts in the build it starts and by the test workers, which all inherit the same key.
 */
export function e2eAccessServerEnv(): Record<string, string> {
  if (!process.env[PRIVATE_ENV]) {
    const { privateKey } = generateKeyPairSync('rsa', { modulusLength: 2048 })
    process.env[PRIVATE_ENV] = JSON.stringify(privateKey.export({ format: 'jwk' }))
  }
  const { d, p, q, dp, dq, qi, ...publicJwk } = JSON.parse(process.env[PRIVATE_ENV] ?? '{}') as JWK
  void [d, p, q, dp, dq, qi]
  return {
    ACCESS_TEAM_DOMAIN: E2E_ACCESS.teamDomain,
    ACCESS_AUD: E2E_ACCESS.aud,
    ACCESS_TEST_JWKS: JSON.stringify({ keys: [{ ...publicJwk, kid: 'e2e', alg: 'RS256' }] }),
  }
}

/** A token as Access sends it, or null outside an E2E run. */
export async function e2eAccessToken(): Promise<string | null> {
  const raw = process.env[PRIVATE_ENV]
  if (!raw) return null
  const key = await importJWK(JSON.parse(raw) as JWK, 'RS256')
  return new SignJWT({ email: 'owner@example.com' })
    .setProtectedHeader({ alg: 'RS256', kid: 'e2e' })
    .setIssuer(`https://${E2E_ACCESS.teamDomain}`)
    .setAudience(E2E_ACCESS.aud)
    .setIssuedAt()
    .setExpirationTime('1h')
    .sign(key)
}

/** Headers for a new browser or request context that should pass Access (empty outside an E2E run). */
export async function accessHeaders(): Promise<Record<string, string>> {
  const token = await e2eAccessToken()
  return token ? { 'cf-access-jwt-assertion': token } : {}
}
