import { buildMessengerUrls } from './messenger-links'

/**
 * Build the text encoded in a QR code for each content type, following the formats phone cameras
 * understand: plain URLs, `WIFI:` (the de facto ZXing format), `mailto:`, `tel:`, vCard 3.0.
 * Pure functions — everything happens on the device.
 */
import type { QrType } from './qr-types'

export { QR_TYPES, type QrType } from './qr-types'

export type QrFields = {
  url?: string
  text?: string
  ssid?: string
  password?: string
  security?: 'WPA' | 'WEP' | 'nopass'
  hidden?: boolean
  phone?: string
  message?: string
  email?: string
  subject?: string
  body?: string
  name?: string
  org?: string
  website?: string
}

export type QrPayload = { ok: true; value: string } | { ok: false; error: string }

/** Turns a phone number into E.164, or null when it isn't valid: `toE164` from `./phone-e164`. */
export type PhoneParser = (phone: string | undefined) => string | null

/** Content types that read a phone number (they need a `PhoneParser`). */
export const QR_PHONE_TYPES: ReadonlySet<QrType> = new Set(['whatsapp', 'phone', 'contact'])

const ok = (value: string): QrPayload => ({ ok: true, value })
const fail = (error: string): QrPayload => ({ ok: false, error })

/** WIFI: fields escape \ ; , : " with a backslash. */
export const escapeWifi = (s: string) => s.replace(/([\\;,:"])/g, '\\$1')
/** vCard 3.0 text values escape \ , ; and newlines. */
const escapeVcard = (s: string) => s.replace(/([\\,;])/g, '\\$1').replace(/\r?\n/g, '\\n')

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

/**
 * The phone parser is passed in rather than imported, so a page can load the phone-number data
 * only for the types in QR_PHONE_TYPES; the other types never call it.
 */
export function buildQrPayload(type: QrType, f: QrFields, e164: PhoneParser): QrPayload {
  switch (type) {
    case 'url': {
      const raw = f.url?.trim() ?? ''
      if (!raw) return fail('Enter a link.')
      const withScheme = /^[a-z][a-z0-9+.-]*:/i.test(raw) ? raw : `https://${raw}`
      try {
        const url = new URL(withScheme)
        if (!/^https?:$/.test(url.protocol)) return fail('Use an http or https link.')
        if (!url.hostname.includes('.')) return fail('Enter a full link, like example.com.')
        return ok(url.toString())
      } catch {
        return fail('That doesn’t look like a link.')
      }
    }
    case 'text': {
      const text = f.text ?? ''
      return text.trim() ? ok(text) : fail('Enter some text.')
    }
    case 'wifi': {
      const ssid = f.ssid ?? ''
      if (!ssid.trim()) return fail('Enter the network name.')
      const security = f.security ?? 'WPA'
      if (security !== 'nopass' && !f.password) return fail('Enter the password, or choose “No password”.')
      const parts = [`T:${security}`, `S:${escapeWifi(ssid)}`]
      if (security !== 'nopass') parts.push(`P:${escapeWifi(f.password ?? '')}`)
      if (f.hidden) parts.push('H:true')
      return ok(`WIFI:${parts.join(';')};;`)
    }
    case 'whatsapp': {
      const number = e164(f.phone)
      if (!number) return fail('Enter a full international number, like +509 3456 7890.')
      return ok(buildMessengerUrls(number, f.message ?? '').whatsapp)
    }
    case 'email': {
      const to = f.email?.trim() ?? ''
      if (!EMAIL_RE.test(to)) return fail('Enter a valid email address.')
      const params = new URLSearchParams()
      if (f.subject?.trim()) params.set('subject', f.subject.trim())
      if (f.body?.trim()) params.set('body', f.body.trim())
      // mailto wants %20 for spaces, not +.
      const query = params.toString().replace(/\+/g, '%20')
      return ok(`mailto:${to}${query ? `?${query}` : ''}`)
    }
    case 'phone': {
      const number = e164(f.phone)
      return number ? ok(`tel:${number}`) : fail('Enter a full international number, like +1 415 555 2671.')
    }
    case 'contact': {
      const name = f.name?.trim() ?? ''
      if (!name) return fail('Enter a name.')
      const number = f.phone?.trim() ? e164(f.phone) : null
      if (f.phone?.trim() && !number) return fail('Enter the phone in international format, like +509 3456 7890.')
      if (f.email?.trim() && !EMAIL_RE.test(f.email.trim())) return fail('Enter a valid email address.')
      const [first, ...rest] = name.split(/\s+/)
      const last = rest.join(' ')
      const lines = [
        'BEGIN:VCARD',
        'VERSION:3.0',
        `N:${escapeVcard(last)};${escapeVcard(first)};;;`,
        `FN:${escapeVcard(name)}`,
        f.org?.trim() && `ORG:${escapeVcard(f.org.trim())}`,
        number && `TEL;TYPE=CELL:${number}`,
        f.email?.trim() && `EMAIL:${f.email.trim()}`,
        f.website?.trim() && `URL:${escapeVcard(f.website.trim())}`,
        'END:VCARD',
      ].filter(Boolean)
      return ok(lines.join('\r\n'))
    }
  }
}
