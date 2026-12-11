import { afterEach, describe, expect, it } from 'bun:test'
import { assertPublicHost, isPrivateAddress, isTestAllowedHost, normalizeUrl } from './url-safety'
import { restoreEnv, stubEnv } from './test-env'

describe('normalizeUrl', () => {
  it('adds https:// to bare domains', () => {
    expect(normalizeUrl('example.com').toString()).toBe('https://example.com/')
    expect(normalizeUrl('  example.com/path ').toString()).toBe('https://example.com/path')
  })

  it('keeps an explicit http scheme', () => {
    expect(normalizeUrl('http://example.com').protocol).toBe('http:')
  })

  it('rejects non-http schemes and bare words', () => {
    expect(() => normalizeUrl('ftp://example.com')).toThrow()
    expect(() => normalizeUrl('file:///etc/passwd')).toThrow()
    expect(() => normalizeUrl('localhost')).toThrow()
  })
})

describe('isPrivateAddress', () => {
  it.each([
    '127.0.0.1',
    '10.1.2.3',
    '172.16.0.1',
    '172.31.255.255',
    '192.168.1.1',
    '169.254.169.254',
    '100.64.0.1',
    '0.0.0.0',
    '224.0.0.1',
    '::1',
    '::',
    'fd00::1',
    'fe80::1',
    '::ffff:127.0.0.1',
  ])('blocks %s', (ip) => expect(isPrivateAddress(ip)).toBe(true))

  it.each(['8.8.8.8', '1.1.1.1', '172.32.0.1', '100.128.0.1', '2606:4700:4700::1111'])('allows %s', (ip) =>
    expect(isPrivateAddress(ip)).toBe(false),
  )
})

describe('assertPublicHost', () => {
  it('rejects literal private IPs, including bracketed IPv6', async () => {
    await expect(assertPublicHost('127.0.0.1')).rejects.toThrow()
    await expect(assertPublicHost('[::1]')).rejects.toThrow()
  })

  it('accepts a literal public IP without DNS', async () => {
    await expect(assertPublicHost('1.1.1.1')).resolves.toBeUndefined()
  })
})

describe('isTestAllowedHost', () => {
  afterEach(() => restoreEnv())

  it('allows only exact listed hosts outside production', () => {
    stubEnv('E2E_ALLOWED_HOSTS', '127.0.0.1')
    expect(isTestAllowedHost('127.0.0.1')).toBe(true)
    expect(isTestAllowedHost('127.0.0.2')).toBe(false)
    expect(isTestAllowedHost('10.0.0.1')).toBe(false)
  })

  it('is always off in production and when unset', () => {
    stubEnv('E2E_ALLOWED_HOSTS', '127.0.0.1')
    stubEnv('NODE_ENV', 'production')
    expect(isTestAllowedHost('127.0.0.1')).toBe(false)
    // ...except on the explicit end-to-end test server.
    stubEnv('E2E_TEST_SERVER', '1')
    expect(isTestAllowedHost('127.0.0.1')).toBe(true)
    stubEnv('E2E_TEST_SERVER', '')
    stubEnv('NODE_ENV', 'development')
    stubEnv('E2E_ALLOWED_HOSTS', '')
    expect(isTestAllowedHost('127.0.0.1')).toBe(false)
  })
})
