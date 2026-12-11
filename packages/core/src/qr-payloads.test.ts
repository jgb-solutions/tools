import { describe, expect, it } from 'bun:test'
import { toE164 } from './phone-e164'
import { buildQrPayload as build, escapeWifi, QR_PHONE_TYPES, type QrFields, type QrType } from './qr-payloads'

const buildQrPayload = (type: QrType, f: QrFields) => build(type, f, toE164)

const value = (p: ReturnType<typeof buildQrPayload>) => (p.ok ? p.value : `ERROR: ${p.error}`)

describe('buildQrPayload', () => {
  it('url: adds https and rejects non-web schemes', () => {
    expect(value(buildQrPayload('url', { url: 'example.com/menu' }))).toBe('https://example.com/menu')
    expect(value(buildQrPayload('url', { url: 'http://shop.ht' }))).toBe('http://shop.ht/')
    expect(buildQrPayload('url', { url: 'javascript:alert(1)' }).ok).toBe(false)
    expect(buildQrPayload('url', { url: 'localhost' }).ok).toBe(false)
  })

  it('wifi: follows the WIFI: format and escapes special characters', () => {
    expect(value(buildQrPayload('wifi', { ssid: 'Cafe', password: 'secret', security: 'WPA' }))).toBe('WIFI:T:WPA;S:Cafe;P:secret;;')
    // Each of \ ; , : " is escaped with a backslash.
    expect(escapeWifi(String.raw`a;b,c:d"e\f`)).toBe(String.raw`a\;b\,c\:d\"e\\f`)
    expect(value(buildQrPayload('wifi', { ssid: 'My;Net', password: String.raw`p:w"d\ `.trim(), security: 'WPA', hidden: true }))).toBe(
      String.raw`WIFI:T:WPA;S:My\;Net;P:p\:w\"d\\;H:true;;`,
    )
    expect(value(buildQrPayload('wifi', { ssid: 'Guest', security: 'nopass' }))).toBe('WIFI:T:nopass;S:Guest;;')
    expect(buildQrPayload('wifi', { ssid: 'Cafe', security: 'WPA' }).ok).toBe(false)
  })

  it('whatsapp: reuses the Text Anyone link builder', () => {
    expect(value(buildQrPayload('whatsapp', { phone: '+509 3456 7890', message: 'Hi there' }))).toBe(
      'https://wa.me/50934567890?text=Hi%20there',
    )
    expect(buildQrPayload('whatsapp', { phone: '3456 7890' }).ok).toBe(false)
  })

  it('email and phone', () => {
    expect(value(buildQrPayload('email', { email: 'hi@example.com', subject: 'Order #12', body: 'Hello there' }))).toBe(
      'mailto:hi@example.com?subject=Order%20%2312&body=Hello%20there',
    )
    expect(buildQrPayload('email', { email: 'nope' }).ok).toBe(false)
    expect(value(buildQrPayload('phone', { phone: '+1 415 555 2671' }))).toBe('tel:+14155552671')
  })

  it('contact: builds a vCard 3.0 with escaping', () => {
    const card = value(
      buildQrPayload('contact', { name: 'Jean Pierre, Jr', phone: '+509 3456 7890', email: 'jp@example.com', org: 'JGB; Tools' }),
    )
    expect(card.split('\r\n')).toEqual([
      'BEGIN:VCARD',
      'VERSION:3.0',
      String.raw`N:Pierre\, Jr;Jean;;;`,
      String.raw`FN:Jean Pierre\, Jr`,
      String.raw`ORG:JGB\; Tools`,
      'TEL;TYPE=CELL:+50934567890',
      'EMAIL:jp@example.com',
      'END:VCARD',
    ])
    expect(buildQrPayload('contact', { name: '' }).ok).toBe(false)
  })
})

describe('phone parsing is only needed for phone types', () => {
  it('never calls the parser for the other types', () => {
    const parser = () => {
      throw new Error('parser called')
    }
    const fields: QrFields = { url: 'example.com', text: 'hi', ssid: 'Home', password: 'secret', email: 'a@b.co', name: 'Ann' }
    for (const type of ['url', 'text', 'wifi', 'email'] as const) {
      expect(QR_PHONE_TYPES.has(type)).toBe(false)
      expect(build(type, fields, parser).ok).toBe(true)
    }
    for (const type of ['whatsapp', 'phone', 'contact'] as const) expect(QR_PHONE_TYPES.has(type)).toBe(true)
  })
})
