import { createHash, createHmac, randomBytes, scrypt, timingSafeEqual } from 'node:crypto'
import { MAX_PASSWORD_LENGTH, MIN_PASSWORD_LENGTH } from '@/lib/password-policy'

/**
 * Admin password hashing: scrypt(HMAC-SHA256(pepper, password), salt).
 *
 * - salt:   16 random bytes per password, stored inside the hash string.
 * - pepper: ADMIN_PASSWORD_PEPPER, a server secret that is never stored in the database, so a
 *           leaked DB alone can't be brute-forced. Changing it invalidates every stored password.
 *
 * Stored format: `scrypt$<N>$<r>$<p>$<salt b64>$<hash b64>` — parameters travel with the hash so
 * they can be raised later (see `needsRehash`).
 */

// One of OWASP's equivalent scrypt settings (N=2^14, r=8, p=5: 16 MiB, about the same work as
// N=2^17, p=1). The N=2^17 setting needs 128 MiB, the whole memory of a Cloudflare Worker.
const PARAMS = { N: 2 ** 14, r: 8, p: 5, keyLen: 64 }
const MIN_PEPPER_LENGTH = 32

export function pepperConfigured(): boolean {
  return (process.env.ADMIN_PASSWORD_PEPPER ?? '').length >= MIN_PEPPER_LENGTH
}

function pepper(): string {
  if (!pepperConfigured()) throw new Error(`ADMIN_PASSWORD_PEPPER must be set (at least ${MIN_PEPPER_LENGTH} characters).`)
  return process.env.ADMIN_PASSWORD_PEPPER!
}

function peppered(password: string): Buffer {
  return createHmac('sha256', pepper()).update(password.normalize('NFKC')).digest()
}

function derive(input: Buffer, salt: Buffer, p: typeof PARAMS): Promise<Buffer> {
  return new Promise((resolve, reject) =>
    scrypt(input, salt, p.keyLen, { N: p.N, r: p.r, p: p.p, maxmem: 256 * p.N * p.r }, (err, key) => (err ? reject(err) : resolve(key))),
  )
}

export async function hashPassword(password: string): Promise<string> {
  const salt = randomBytes(16)
  const hash = await derive(peppered(password), salt, PARAMS)
  return ['scrypt', PARAMS.N, PARAMS.r, PARAMS.p, salt.toString('base64'), hash.toString('base64')].join('$')
}

function parse(stored: string) {
  const [alg, N, r, p, salt, hash] = stored.split('$')
  if (alg !== 'scrypt' || !salt || !hash) return null
  const params = { N: Number(N), r: Number(r), p: Number(p), keyLen: Buffer.from(hash, 'base64').length }
  if (![params.N, params.r, params.p].every(Number.isInteger)) return null
  return { params, salt: Buffer.from(salt, 'base64'), hash: Buffer.from(hash, 'base64') }
}

export async function verifyPassword(password: string, stored: string): Promise<boolean> {
  const parsed = parse(stored)
  if (!parsed) return false
  const candidate = await derive(peppered(password), parsed.salt, parsed.params)
  return candidate.length === parsed.hash.length && timingSafeEqual(candidate, parsed.hash)
}

/** True when the stored hash uses other parameters than today's: rehash on next login. */
export function needsRehash(stored: string): boolean {
  const parsed = parse(stored)
  const { N, r, p, keyLen } = parsed?.params ?? {}
  return !parsed || N !== PARAMS.N || r !== PARAMS.r || p !== PARAMS.p || keyLen !== PARAMS.keyLen
}

let dummyHash: Promise<string> | undefined
/** Spend the same time as a real check when the username doesn't exist (no user enumeration). */
export async function burnVerify(password: string): Promise<void> {
  dummyHash ??= hashPassword(randomBytes(16).toString('hex'))
  await verifyPassword(password, await dummyHash)
}

/** Constant-time string comparison (via HMAC so lengths don't leak). */
export function safeEqualStrings(a: string, b: string): boolean {
  const key = randomBytes(32)
  const ha = createHmac('sha256', key).update(a).digest()
  const hb = createHmac('sha256', key).update(b).digest()
  return timingSafeEqual(ha, hb)
}

export function validateNewPassword(password: string, username?: string): string | null {
  if (password.length < MIN_PASSWORD_LENGTH) return `Use at least ${MIN_PASSWORD_LENGTH} characters.`
  if (password.length > MAX_PASSWORD_LENGTH) return 'That password is too long.'
  if (username && password.toLowerCase().includes(username.toLowerCase())) return "Don't include the username in the password."
  return null
}

export const newSessionToken = () => randomBytes(32).toString('base64url')
export const sha256 = (value: string) => createHash('sha256').update(value).digest('hex')
/** Peppered IP hash for rate limiting — the raw IP is never stored. */
export const hashIp = (ip: string) => createHmac('sha256', pepper()).update(`ip:${ip}`).digest('hex')
