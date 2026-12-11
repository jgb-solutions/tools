import type { RangeDays } from '@/lib/admin-filters'

/** Shared optional `?days=` search param: 7, 30 or 90 (the loader defaults it to 30). */
export function validateRangeSearch(search: Record<string, unknown>): { days?: RangeDays } {
  const days = Number(search.days)
  return days === 7 || days === 30 || days === 90 ? { days } : {}
}
