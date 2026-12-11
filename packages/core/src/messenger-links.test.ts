import { describe, expect, it } from 'bun:test'
import { buildMessengerUrls } from './messenger-links'

describe('buildMessengerUrls', () => {
  const number = '+50934567890'

  it('builds a link for every platform', () => {
    expect(buildMessengerUrls(number)).toEqual({
      whatsapp: 'https://wa.me/50934567890',
      telegram: 'https://t.me/+50934567890',
      signal: 'https://signal.me/#p/+50934567890',
      sms: 'sms:+50934567890',
      viber: 'viber://chat?number=%2B50934567890',
    })
  })

  it('adds an encoded message where the platform supports it', () => {
    const urls = buildMessengerUrls(number, '  Hi & bye?  ')
    expect(urls.whatsapp).toBe('https://wa.me/50934567890?text=Hi%20%26%20bye%3F')
    expect(urls.sms).toBe('sms:+50934567890?&body=Hi%20%26%20bye%3F')
    expect(urls.telegram).toBe('https://t.me/+50934567890')
  })

  it('ignores a whitespace-only message', () => {
    expect(buildMessengerUrls(number, '   ').whatsapp).toBe('https://wa.me/50934567890')
  })
})
