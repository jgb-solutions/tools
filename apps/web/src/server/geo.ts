import { readRequestInfo } from './request-info'

/**
 * Approximate visitor location: country + region only, never city or IP. From Cloudflare's
 * location data for the connection, passed on by the Worker entry (src/server/request-info.ts; in
 * development and E2E, DEV_FAKE_GEO="US-CA").
 */
export type Geo = { country: string | null; region: string | null }

const COUNTRY_RE = /^[A-Z]{2}$/
const REGION_RE = /^[A-Z0-9]{1,3}$/
// "XX" = unknown, "T1" = Tor (Cloudflare) — not real countries.
const NOT_A_COUNTRY = new Set(['XX', 'T1'])

function clean(country?: string | null, region?: string | null): Geo {
  const c = country?.trim().toUpperCase()
  if (!c || !COUNTRY_RE.test(c) || NOT_A_COUNTRY.has(c)) return { country: null, region: null }
  const r = region?.trim().toUpperCase()
  return { country: c, region: r && REGION_RE.test(r) ? r : null }
}

export function getRequestGeo(headers: Headers): Geo {
  return clean(readRequestInfo(headers, 'x-jgb-country'), readRequestInfo(headers, 'x-jgb-region'))
}

/**
 * City and time zone for the "What's My IP" tool only: shown back to the visitor, never stored.
 */
export type Place = { city: string | null; timezone: string | null }

const TIMEZONE_RE = /^[A-Za-z_]+(?:\/[A-Za-z0-9_+-]+){0,2}$/

function cleanPlace(city: string | null, timezone: string | null): Place {
  const c = city?.trim().slice(0, 80) || null
  const tz = timezone?.trim()
  return { city: c, timezone: tz && TIMEZONE_RE.test(tz) ? tz : null }
}

export function getRequestPlace(headers: Headers): Place {
  return cleanPlace(readRequestInfo(headers, 'x-jgb-city'), readRequestInfo(headers, 'x-jgb-timezone'))
}
