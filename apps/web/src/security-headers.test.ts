import { describe, expect, it } from 'bun:test'
import { contentSecurityPolicy, createNonce, securityHeaders } from '../security-headers'
import { SITE } from './site'

describe('contentSecurityPolicy', () => {
  it('is a strict nonce policy, as Google requires for AdSense', () => {
    const csp = contentSecurityPolicy('abc123')
    expect(csp).toContain("script-src 'nonce-abc123' 'strict-dynamic'")
    expect(csp).toContain("object-src 'none'")
    expect(csp).toContain("frame-ancestors 'none'")
    expect(csp).toContain('frame-src https:')
  })
})

describe('createNonce', () => {
  it('returns a new 128-bit base64 value each time', () => {
    const a = createNonce()
    expect(a).toMatch(/^[A-Za-z0-9+/]{22}==$/)
    expect(createNonce()).not.toBe(a)
  })
})

describe('securityHeaders', () => {
  it('leaves the Topics API available for personalised ads', () => {
    expect(securityHeaders['Permissions-Policy']).not.toContain('browsing-topics')
  })
})

describe('AdSense settings', () => {
  it('has the publisher ID from ads.txt and a real ad unit ID for tool pages', () => {
    expect(SITE.adsense.client).toBe('ca-pub-1452812638164042')
    expect(SITE.adsense.displaySlot).toMatch(/^\d{10}$/)
  })
})
