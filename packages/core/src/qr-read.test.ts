import { describe, expect, it } from 'bun:test'
import { toE164 } from './phone-e164'
import { buildQrPayload } from './qr-payloads'
import { MAX_QR_TEXT, readQr } from './qr-read'

describe('readQr: links', () => {
  it('reads https links with no warnings', () => {
    expect(readQr('https://tools.jgb.solutions/qr-code')).toEqual({
      kind: 'url',
      url: 'https://tools.jgb.solutions/qr-code',
      host: 'tools.jgb.solutions',
      warnings: [],
    })
  })

  it('warns about http, punycode, IP addresses and hidden user names', () => {
    const warn = (s: string) => {
      const r = readQr(s)
      return r.kind === 'url' ? r.warnings : r.kind
    }
    expect(warn('http://example.com')).toEqual(['insecure'])
    expect(warn('https://xn--pple-43d.com/login')).toEqual(['punycode'])
    // A look-alike typed in Unicode is turned into punycode by the URL parser, so it's caught too.
    expect(warn('https://аpple.com')).toEqual(['punycode'])
    expect(warn('https://192.168.1.1/admin')).toEqual(['ip-address'])
    expect(warn('https://[::1]/')).toEqual(['ip-address'])
    expect(warn('https://paypal.com@evil.example/')).toEqual(['credentials'])
    expect(warn('http://user:pw@10.0.0.1')).toEqual(['insecure', 'ip-address', 'credentials'])
  })

  it('shows the normalised address, so hidden tricks are visible', () => {
    const r = readQr('HTTPS://Example.COM/a b'.replace(' ', '%20'))
    expect(r.kind === 'url' && r.url).toBe('https://example.com/a%20b')
  })

  it('never turns other schemes into links', () => {
    for (const s of [
      'javascript:alert(1)',
      'JavaScript:alert(document.cookie)',
      'data:text/html,<script>alert(1)</script>',
      'intent://scan/#Intent;scheme=zxing;end',
      'file:///etc/passwd',
      'vbscript:msgbox',
    ]) {
      const r = readQr(s)
      expect(r.kind).toBe('text')
      expect(r.kind === 'text' && r.scheme).toBe(s.split(':')[0]!.toLowerCase())
    }
  })

  it('keeps text that only starts like a link as text', () => {
    expect(readQr('https://example.com is our new site').kind).toBe('text')
    expect(readQr('https://').kind).toBe('text')
  })
})

describe('readQr: Wi-Fi', () => {
  it('reads what our own generator makes, escapes included', () => {
    const p = buildQrPayload('wifi', { ssid: 'My;Net', password: String.raw`p:w"d\x`, security: 'WPA', hidden: true }, toE164)
    expect(p.ok && readQr(p.value)).toEqual({
      kind: 'wifi',
      ssid: 'My;Net',
      password: String.raw`p:w"d\x`,
      security: 'WPA',
      hidden: true,
    })
  })

  it('reads fields in any order and open networks', () => {
    expect(readQr('WIFI:S:Guest;T:nopass;;')).toEqual({ kind: 'wifi', ssid: 'Guest', password: null, security: 'nopass', hidden: false })
    expect(readQr('wifi:P:secret;S:Cafe;T:WEP;;')).toMatchObject({ ssid: 'Cafe', password: 'secret', security: 'WEP' })
    // No type, but a password: still a protected network.
    expect(readQr('WIFI:S:Home;P:hunter22;;')).toMatchObject({ security: 'WPA', password: 'hunter22' })
    expect(readQr('WIFI:T:WPA2-EAP;S:Work;P:x;;')).toMatchObject({ security: 'WPA' })
  })

  it('falls back to text when there is no network name', () => {
    expect(readQr('WIFI:T:WPA;P:x;;').kind).toBe('text')
  })
})

describe('readQr: email, phone, SMS, places', () => {
  it('mailto and MATMSG', () => {
    expect(readQr('mailto:hi@example.com?subject=Order%20%2312&body=Hello%20there')).toEqual({
      kind: 'email',
      to: 'hi@example.com',
      subject: 'Order #12',
      body: 'Hello there',
    })
    // `+` stays a plus sign in mailto (it isn't a form).
    expect(readQr('mailto:a+b@example.com')).toMatchObject({ to: 'a+b@example.com', subject: null })
    expect(readQr('MATMSG:TO:hi@example.com;SUB:Hi;BODY:See you;;')).toEqual({
      kind: 'email',
      to: 'hi@example.com',
      subject: 'Hi',
      body: 'See you',
    })
    expect(readQr('mailto:').kind).toBe('text')
  })

  it('tel, sms and SMSTO', () => {
    expect(readQr('tel:+14155552671')).toEqual({ kind: 'phone', number: '+14155552671' })
    expect(readQr('tel:').kind).toBe('text')
    expect(readQr('sms:+50934567890?body=Hi%20there')).toEqual({ kind: 'sms', number: '+50934567890', body: 'Hi there' })
    expect(readQr('SMSTO:+50934567890:Meet at 5:30')).toEqual({ kind: 'sms', number: '+50934567890', body: 'Meet at 5:30' })
    expect(readQr('smsto:+50934567890')).toEqual({ kind: 'sms', number: '+50934567890', body: null })
  })

  it('geo', () => {
    expect(readQr('geo:18.5392,-72.3364?q=Port-au-Prince')).toEqual({ kind: 'geo', lat: 18.5392, lon: -72.3364, query: 'Port-au-Prince' })
    expect(readQr('geo:48.8584,2.2945;u=35')).toMatchObject({ lat: 48.8584, lon: 2.2945, query: null })
    expect(readQr('geo:200,10').kind).toBe('text')
    expect(readQr('geo:abc').kind).toBe('text')
  })
})

describe('readQr: contacts', () => {
  it('reads what our own generator makes', () => {
    const p = buildQrPayload(
      'contact',
      { name: 'Marie Claire Jean', org: 'Café, Inc.', phone: '+509 3456 7890', email: 'mc@example.com', website: 'https://example.com' },
      toE164,
    )
    expect(p.ok && readQr(p.value)).toEqual({
      kind: 'contact',
      name: 'Marie Claire Jean',
      org: 'Café, Inc.',
      phones: ['+50934567890'],
      emails: ['mc@example.com'],
      urls: ['https://example.com'],
    })
  })

  it('reads vCard 4.0 with folded lines, groups and the N field when FN is missing', () => {
    const card = [
      'BEGIN:VCARD',
      'VERSION:4.0',
      'N:Doe;Jane;Q.;;',
      'item1.TEL;TYPE=cell:tel:+1-555-0100',
      'EMAIL;TYPE=work:jane@exa',
      ' mple.com',
      'NOTE:Line one\\nLine two',
      'END:VCARD',
    ].join('\n')
    expect(readQr(card)).toEqual({
      kind: 'contact',
      name: 'Jane Q. Doe',
      org: null,
      phones: ['+1-555-0100'],
      emails: ['jane@example.com'],
      urls: [],
    })
  })

  it('reads MeCard', () => {
    expect(readQr('MECARD:N:Doe,John;TEL:+15550100;TEL:+15550101;EMAIL:j@example.com;URL:https\\://example.com;;')).toEqual({
      kind: 'contact',
      name: 'John Doe',
      org: null,
      phones: ['+15550100', '+15550101'],
      emails: ['j@example.com'],
      urls: ['https://example.com'],
    })
  })

  it('falls back to text for an empty card', () => {
    expect(readQr('BEGIN:VCARD\nVERSION:3.0\nEND:VCARD').kind).toBe('text')
  })
})

describe('readQr: plain text', () => {
  it('keeps text as it is, with no scheme', () => {
    expect(readQr('Table 12 · Wi-Fi password on the menu')).toEqual({
      kind: 'text',
      text: 'Table 12 · Wi-Fi password on the menu',
      scheme: null,
    })
    // A word followed by a colon in a sentence isn't a scheme.
    expect(readQr('Note: closed on Sunday')).toEqual({ kind: 'text', text: 'Note: closed on Sunday', scheme: null })
    expect(readQr('example.com').kind).toBe('text')
  })

  it('caps the length to what a QR code can hold', () => {
    const r = readQr('a'.repeat(MAX_QR_TEXT + 500))
    expect(r.kind === 'text' && r.text.length).toBe(MAX_QR_TEXT)
  })
})
