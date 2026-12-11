/**
 * Read the text inside a scanned QR code into something the screen can show safely: the mirror of
 * `qr-payloads.ts`. It understands what phone cameras understand (web links, `WIFI:`, `mailto:` and
 * `MATMSG:`, `tel:`, `sms:`/`SMSTO:`, `geo:`, vCard and MeCard) and returns everything else as plain
 * text. Pure functions: scanning happens on the device and nothing here touches the network.
 *
 * Safety rules the screens rely on:
 * - Only `http:` and `https:` addresses become links (`kind: 'url'`). Anything else that looks like a
 *   link (`javascript:`, `data:`, `intent:`, `file:`…) stays plain text, with its scheme noted.
 * - Links carry warnings (not https, look-alike letters, a bare IP address, a hidden user name) so
 *   the screen can show them before the user decides to open it. Nothing is ever opened on its own.
 */

/** Something to tell the user about a link before they open it. */
export type UrlWarning = 'insecure' | 'punycode' | 'ip-address' | 'credentials'

export type WifiSecurity = 'WPA' | 'WEP' | 'nopass'

export type QrContent =
  | { kind: 'url'; url: string; host: string; warnings: UrlWarning[] }
  | { kind: 'wifi'; ssid: string; password: string | null; security: WifiSecurity; hidden: boolean }
  | { kind: 'email'; to: string; subject: string | null; body: string | null }
  | { kind: 'phone'; number: string }
  | { kind: 'sms'; number: string; body: string | null }
  | { kind: 'contact'; name: string | null; org: string | null; phones: string[]; emails: string[]; urls: string[] }
  | { kind: 'geo'; lat: number; lon: number; query: string | null }
  /** Anything else. `scheme` is set when it looks like a link we deliberately don't open. */
  | { kind: 'text'; text: string; scheme: string | null }

export type QrKind = QrContent['kind']

/** The most a QR code can hold is 7,089 digits; anything longer didn't come from one. */
export const MAX_QR_TEXT = 8000

const SCHEME_RE = /^([a-z][a-z0-9+.-]{1,30}):/i

export function readQr(raw: string): QrContent {
  const text = raw.length > MAX_QR_TEXT ? raw.slice(0, MAX_QR_TEXT) : raw
  const trimmed = text.trim()
  const upper = trimmed.slice(0, 12).toUpperCase()

  if (upper.startsWith('WIFI:')) return readWifi(trimmed) ?? plain(text)
  if (upper.startsWith('BEGIN:VCARD')) return readVcard(trimmed) ?? plain(text)
  if (upper.startsWith('MECARD:')) return readMecard(trimmed) ?? plain(text)
  if (upper.startsWith('MATMSG:')) return readMatmsg(trimmed) ?? plain(text)
  if (upper.startsWith('SMSTO:')) return readSmsto(trimmed) ?? plain(text)

  const scheme = SCHEME_RE.exec(trimmed)?.[1]?.toLowerCase()
  switch (scheme) {
    case 'http':
    case 'https':
      return readUrl(trimmed) ?? plain(text)
    case 'mailto':
      return readMailto(trimmed) ?? plain(text)
    case 'tel':
      return readTel(trimmed) ?? plain(text)
    case 'sms':
    case 'smsto':
      return readSms(trimmed) ?? plain(text)
    case 'geo':
      return readGeo(trimmed) ?? plain(text)
  }
  return plain(text)
}

/** Plain text, noting a link-like scheme we don't open (but not `note:`-style words in a sentence). */
function plain(text: string): QrContent {
  const m = SCHEME_RE.exec(text.trim())
  const scheme = m && !/\s/.test(text.trim().slice(0, m[0].length + 1)) ? m[1]!.toLowerCase() : null
  return { kind: 'text', text, scheme }
}

// ---------------------------------------------------------------------------------------------- //
// Links

function readUrl(s: string): QrContent | null {
  // A real link has no spaces or line breaks; text that merely starts with one stays text.
  if (/\s/.test(s)) return null
  let url: URL
  try {
    url = new URL(s)
  } catch {
    return null
  }
  if (url.protocol !== 'http:' && url.protocol !== 'https:') return null
  if (!url.hostname) return null
  const warnings: UrlWarning[] = []
  if (url.protocol === 'http:') warnings.push('insecure')
  if (url.hostname.split('.').some((label) => label.startsWith('xn--'))) warnings.push('punycode')
  if (/^\d{1,3}(\.\d{1,3}){3}$/.test(url.hostname) || url.hostname.startsWith('[')) warnings.push('ip-address')
  if (url.username || url.password) warnings.push('credentials')
  return { kind: 'url', url: url.href, host: url.host, warnings }
}

// ---------------------------------------------------------------------------------------------- //
// Field lists: WIFI:, MECARD:, MATMSG: all use `KEY:value;` with backslash escapes.

/** Splits `A:1;B:x\;y;;` into [['A','1'],['B','x;y']], honouring backslash escapes. */
function fields(body: string): [string, string][] {
  const out: [string, string][] = []
  let cur = ''
  const flush = () => {
    const i = cur.indexOf(':')
    if (i > 0) out.push([cur.slice(0, i).trim().toUpperCase(), cur.slice(i + 1)])
    cur = ''
  }
  for (let i = 0; i < body.length; i++) {
    const c = body[i]!
    if (c === '\\' && i + 1 < body.length) {
      cur += body[++i]
    } else if (c === ';') {
      flush()
    } else {
      cur += c
    }
  }
  flush()
  return out
}

/** The fields by key; a key can repeat (a MeCard with two phone numbers). */
function fieldMap(body: string): Map<string, string[]> {
  const map = new Map<string, string[]>()
  for (const [k, v] of fields(body)) map.set(k, [...(map.get(k) ?? []), v])
  return map
}

const first = (map: Map<string, string[]>, key: string) => map.get(key)?.[0] ?? null
const nonEmpty = (s: string | null | undefined) => (s && s.trim() ? s : null)

function readWifi(s: string): QrContent | null {
  const map = fieldMap(s.slice('WIFI:'.length))
  const ssid = first(map, 'S')
  if (!ssid) return null
  const t = (first(map, 'T') ?? '').toUpperCase()
  const security: WifiSecurity = t === 'WEP' ? 'WEP' : t === 'NOPASS' || t === '' ? 'nopass' : 'WPA'
  const password = nonEmpty(first(map, 'P'))
  return {
    kind: 'wifi',
    ssid,
    // A code without a type but with a password is still a protected network.
    security: security === 'nopass' && password ? 'WPA' : security,
    password: security === 'nopass' && !password ? null : password,
    hidden: (first(map, 'H') ?? '').toLowerCase() === 'true',
  }
}

function readMecard(s: string): QrContent | null {
  const map = fieldMap(s.slice('MECARD:'.length))
  // MeCard names are "Last,First".
  const n = first(map, 'N')
  const name = n
    ? n
        .split(',')
        .map((p) => p.trim())
        .filter(Boolean)
        .reverse()
        .join(' ')
    : null
  const contact = {
    kind: 'contact' as const,
    name: nonEmpty(name),
    org: nonEmpty(first(map, 'ORG')),
    phones: (map.get('TEL') ?? []).map((t) => t.trim()).filter(Boolean),
    emails: (map.get('EMAIL') ?? []).map((t) => t.trim()).filter(Boolean),
    urls: (map.get('URL') ?? []).map((t) => t.trim()).filter(Boolean),
  }
  return isEmptyContact(contact) ? null : contact
}

function readMatmsg(s: string): QrContent | null {
  const map = fieldMap(s.slice('MATMSG:'.length))
  const to = nonEmpty(first(map, 'TO'))?.trim()
  if (!to) return null
  return { kind: 'email', to, subject: nonEmpty(first(map, 'SUB')), body: nonEmpty(first(map, 'BODY')) }
}

function readSmsto(s: string): QrContent | null {
  // SMSTO:number:message (the message may itself hold colons).
  const rest = s.slice('SMSTO:'.length)
  const i = rest.indexOf(':')
  const number = (i === -1 ? rest : rest.slice(0, i)).trim()
  if (!number) return null
  return { kind: 'sms', number, body: i === -1 ? null : nonEmpty(rest.slice(i + 1)) }
}

// ---------------------------------------------------------------------------------------------- //
// URI schemes

function decode(s: string): string {
  try {
    return decodeURIComponent(s)
  } catch {
    return s
  }
}

/** The query of a `scheme:path?query` string, read without letting `+` turn into spaces. */
function query(s: string): Map<string, string> {
  const q = s.indexOf('?')
  const map = new Map<string, string>()
  if (q === -1) return map
  for (const part of s.slice(q + 1).split('&')) {
    const eq = part.indexOf('=')
    if (eq <= 0) continue
    const key = decode(part.slice(0, eq)).toLowerCase()
    if (!map.has(key)) map.set(key, decode(part.slice(eq + 1)))
  }
  return map
}

const path = (s: string) => {
  const start = s.indexOf(':') + 1
  const q = s.indexOf('?')
  return decode(s.slice(start, q === -1 ? undefined : q)).trim()
}

function readMailto(s: string): QrContent | null {
  const q = query(s)
  const to = path(s) || q.get('to')?.trim() || ''
  if (!to) return null
  return { kind: 'email', to, subject: nonEmpty(q.get('subject')), body: nonEmpty(q.get('body')) }
}

function readTel(s: string): QrContent | null {
  const number = path(s)
  return /\d/.test(number) ? { kind: 'phone', number } : null
}

function readSms(s: string): QrContent | null {
  // sms:+123?body=hi, or the older smsto:+123:hi.
  const q = query(s)
  let number = path(s)
  let body = nonEmpty(q.get('body'))
  const colon = number.indexOf(':')
  if (colon !== -1) {
    body ??= nonEmpty(number.slice(colon + 1))
    number = number.slice(0, colon).trim()
  }
  return /\d/.test(number) ? { kind: 'sms', number, body } : null
}

function readGeo(s: string): QrContent | null {
  const [lat, lon] = path(s).split(';')[0]!.split(',').map(Number)
  if (lat === undefined || lon === undefined || !Number.isFinite(lat) || !Number.isFinite(lon)) return null
  if (Math.abs(lat) > 90 || Math.abs(lon) > 180) return null
  return { kind: 'geo', lat, lon, query: nonEmpty(query(s).get('q')) }
}

// ---------------------------------------------------------------------------------------------- //
// vCard (2.1, 3.0 and 4.0)

const unescapeVcard = (s: string) => s.replace(/\\([nN,;\\])/g, (_, c: string) => (c === 'n' || c === 'N' ? '\n' : c))

function readVcard(s: string): QrContent | null {
  // Unfold continuation lines (a line starting with a space or tab continues the one before).
  const lines = s
    .replace(/\r\n?/g, '\n')
    .replace(/\n[ \t]/g, '')
    .split('\n')
  let fn: string | null = null
  let n: string | null = null
  let org: string | null = null
  const phones: string[] = []
  const emails: string[] = []
  const urls: string[] = []
  for (const line of lines) {
    const colon = line.indexOf(':')
    if (colon <= 0) continue
    // "item1.TEL;TYPE=CELL" → "TEL"
    const name = line.slice(0, colon).split(';')[0]!.split('.').pop()!.toUpperCase()
    const value = line.slice(colon + 1)
    switch (name) {
      case 'FN':
        fn = unescapeVcard(value).trim()
        break
      case 'N':
        // Family;Given;Additional;Prefix;Suffix → "Given Additional Family"
        {
          const [family = '', given = '', additional = ''] = splitVcard(value).map((p) => p.trim())
          n = [given, additional, family].filter(Boolean).join(' ')
        }
        break
      case 'ORG':
        org = splitVcard(value)
          .map((p) => p.trim())
          .filter(Boolean)
          .join(', ')
        break
      case 'TEL':
        phones.push(unescapeVcard(value).replace(/^tel:/i, '').trim())
        break
      case 'EMAIL':
        emails.push(unescapeVcard(value).trim())
        break
      case 'URL':
        urls.push(unescapeVcard(value).trim())
        break
    }
  }
  const contact = {
    kind: 'contact' as const,
    name: nonEmpty(fn) ?? nonEmpty(n),
    org: nonEmpty(org),
    phones: phones.filter(Boolean),
    emails: emails.filter(Boolean),
    urls: urls.filter(Boolean),
  }
  return isEmptyContact(contact) ? null : contact
}

/** Splits a structured vCard value on unescaped `;`, unescaping each part. */
function splitVcard(value: string): string[] {
  return value.split(/(?<!\\);/).map(unescapeVcard)
}

function isEmptyContact(c: Extract<QrContent, { kind: 'contact' }>): boolean {
  return !c.name && !c.org && c.phones.length === 0 && c.emails.length === 0 && c.urls.length === 0
}

// ---------------------------------------------------------------------------------------------- //
// Display helpers shared by the web page and the app

export const URL_WARNING_TEXT: Record<UrlWarning, string> = {
  insecure: 'This link isn’t secure (http, not https). Don’t enter passwords or payment details on it.',
  punycode: 'This address uses look-alike letters from another alphabet. It may be pretending to be a site you know.',
  'ip-address': 'This link goes to a bare IP address instead of a website name. Check you trust it.',
  credentials: 'This link hides a user name before the site’s address, a trick used to disguise where it goes.',
}

export const QR_KIND_LABEL: Record<QrKind, string> = {
  url: 'Link',
  wifi: 'Wi-Fi network',
  email: 'Email',
  phone: 'Phone number',
  sms: 'Text message',
  contact: 'Contact',
  geo: 'Location',
  text: 'Text',
}
