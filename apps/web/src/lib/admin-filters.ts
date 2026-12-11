/**
 * URL/search filters of the admin pages, parsed leniently (bad values fall back to defaults). Shared
 * by the admin routes' validateSearch and the admin RPC procedures' inputs, so both apply the same
 * rules. Plain functions with no dependencies: route configs ship in the main bundle.
 */
const RANGES = [7, 30, 90] as const
export type RangeDays = (typeof RANGES)[number]

const LOOKUP_DAYS = [0, 1, 7, 30, 90] as const
const STATUSES = ['', 'up', 'down', 'unreachable'] as const

export type LookupFilters = {
  page: number
  q: string
  country: string
  status: (typeof STATUSES)[number]
  days: (typeof LOOKUP_DAYS)[number]
}

/** A field of an object-like value, or undefined. */
function field(data: unknown, key: string): unknown {
  return typeof data === 'object' && data !== null ? Reflect.get(data, key) : undefined
}

export function parseDays(data: unknown): { days: RangeDays } {
  const n = Number(field(data, 'days'))
  return { days: RANGES.find((r) => r === n) ?? 30 }
}

export function parseLookupFilters(data: unknown): LookupFilters {
  const page = Math.max(1, Math.min(10_000, Math.floor(Number(field(data, 'page')) || 1)))
  const rawQ = field(data, 'q')
  const q = typeof rawQ === 'string' ? rawQ.trim().toLowerCase().slice(0, 100) : ''
  // '' = any, '??' = unknown location, otherwise an ISO country code.
  const rawCountry = field(data, 'country')
  const country = typeof rawCountry === 'string' && /^([A-Z]{2}|\?\?)$/.test(rawCountry) ? rawCountry : ''
  const rawStatus = field(data, 'status')
  const status = STATUSES.find((s) => s === rawStatus) ?? ''
  const n = Number(field(data, 'days'))
  const days = LOOKUP_DAYS.find((d) => d === n) ?? 0
  return { page, q, country, status, days }
}
