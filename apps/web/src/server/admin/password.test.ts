import { afterEach, beforeEach, describe, expect, it } from 'bun:test'
import { hashPassword, needsRehash, pepperConfigured, safeEqualStrings, validateNewPassword, verifyPassword } from './password'
import { restoreEnv, stubEnv } from '../test-env'

const PEPPER_A = 'a'.repeat(40)
const PEPPER_B = 'b'.repeat(40)

describe('admin password hashing', () => {
  beforeEach(() => stubEnv('ADMIN_PASSWORD_PEPPER', PEPPER_A))
  afterEach(() => restoreEnv())

  it('verifies the right password and rejects others', async () => {
    const stored = await hashPassword('correct horse battery staple')
    expect(stored).toMatch(/^scrypt\$16384\$8\$5\$[A-Za-z0-9+/=]+\$[A-Za-z0-9+/=]+$/)
    expect(await verifyPassword('correct horse battery staple', stored)).toBe(true)
    expect(await verifyPassword('correct horse battery stapl', stored)).toBe(false)
    expect(await verifyPassword('', stored)).toBe(false)
  })

  it('salts every hash differently', async () => {
    expect(await hashPassword('same password here')).not.toBe(await hashPassword('same password here'))
  })

  it('depends on the pepper: a leaked hash is useless with a different pepper', async () => {
    const stored = await hashPassword('correct horse battery staple')
    stubEnv('ADMIN_PASSWORD_PEPPER', PEPPER_B)
    expect(await verifyPassword('correct horse battery staple', stored)).toBe(false)
  })

  it('refuses to hash without a long enough pepper', async () => {
    stubEnv('ADMIN_PASSWORD_PEPPER', 'short')
    expect(pepperConfigured()).toBe(false)
    await expect(hashPassword('whatever password')).rejects.toThrow(/ADMIN_PASSWORD_PEPPER/)
  })

  it('rejects malformed stored hashes and flags other parameters for rehash', async () => {
    expect(await verifyPassword('x', 'not-a-hash')).toBe(false)
    expect(needsRehash('scrypt$16384$8$1$c2FsdA==$aGFzaA==')).toBe(true)
    expect(needsRehash('scrypt$131072$8$1$c2FsdA==$aGFzaA==')).toBe(true)
    expect(needsRehash(await hashPassword('fresh password 123'))).toBe(false)
  })
})

describe('validateNewPassword', () => {
  it('enforces length and no username', () => {
    expect(validateNewPassword('short')).toMatch(/12/)
    expect(validateNewPassword('jgb000-is-my-password', 'jgb000')).toMatch(/username/)
    expect(validateNewPassword('a long enough passphrase', 'jgb000')).toBeNull()
  })
})

describe('safeEqualStrings', () => {
  it('compares exactly', () => {
    expect(safeEqualStrings('abc', 'abc')).toBe(true)
    expect(safeEqualStrings('abc', 'abd')).toBe(false)
    expect(safeEqualStrings('abc', 'abcd')).toBe(false)
  })
})
