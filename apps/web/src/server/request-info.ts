import { isDevOrTest } from './test-mode'

/**
 * The visitor's IP and approximate location, as our own request headers. Set by the Worker entry
 * (src/server.ts) from what Cloudflare knows about the connection, after it deletes any copy a
 * client sent, so they can be trusted. Read by src/server/geo.ts and src/server/client-ip.ts.
 */
export const REQUEST_INFO_HEADERS = ['x-jgb-ip', 'x-jgb-country', 'x-jgb-region', 'x-jgb-city', 'x-jgb-timezone'] as const

type Info = { ip?: string | null; country?: string | null; region?: string | null; city?: string | null; timezone?: string | null }

export function requestInfoHeaders(request: Request): Record<string, string> {
  return toHeaders(isDevOrTest() ? testInfo(request) : cloudflareInfo(request))
}

/** Cloudflare: the connecting IP and `request.cf` (country, region code, city, time zone). */
function cloudflareInfo(request: Request): Info {
  const cf = request.cf
  const text = (v: unknown) => (typeof v === 'string' && v ? v : null)
  return {
    ip: request.headers.get('cf-connecting-ip'),
    country: text(cf?.country),
    region: text(cf?.regionCode),
    city: text(cf?.city),
    timezone: text(cf?.timezone),
  }
}

/**
 * Development and the E2E test server: the first X-Forwarded-For address (tests give each client
 * its own, so per-IP limits don't leak between tests) and a fake location from DEV_FAKE_GEO
 * ("US-CA"), DEV_FAKE_CITY and DEV_FAKE_TIMEZONE.
 */
function testInfo(request: Request): Info {
  const [country, region] = (process.env.DEV_FAKE_GEO ?? '').split('-')
  return {
    ip: request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || request.headers.get('cf-connecting-ip'),
    country,
    region,
    city: process.env.DEV_FAKE_CITY,
    timezone: process.env.DEV_FAKE_TIMEZONE,
  }
}

function toHeaders(info: Info): Record<string, string> {
  const out: Record<string, string> = {}
  const set = (name: (typeof REQUEST_INFO_HEADERS)[number], value: string | null | undefined) => {
    // Encoded: header values can't carry every character a city name can.
    if (value) out[name] = encodeURIComponent(value)
  }
  set('x-jgb-ip', info.ip)
  set('x-jgb-country', info.country)
  set('x-jgb-region', info.region)
  set('x-jgb-city', info.city)
  set('x-jgb-timezone', info.timezone)
  return out
}

/** One of the headers above, decoded (null when absent or malformed). */
export function readRequestInfo(headers: Headers, name: (typeof REQUEST_INFO_HEADERS)[number]): string | null {
  const raw = headers.get(name)
  if (!raw) return null
  try {
    return decodeURIComponent(raw)
  } catch {
    return null
  }
}
