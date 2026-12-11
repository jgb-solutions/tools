import type { Messages } from '@jgb/core/i18n'
import type { Translator } from '@jgb-solutions/kit/i18n'

/** "just now", "5m ago", "3h ago", "2d ago" — compact relative time for recent lists. */
export function timeAgo(iso: string, t: Translator<Messages>, now = Date.now()): string {
  const s = Math.max(0, Math.round((now - new Date(iso).getTime()) / 1000))
  if (s < 45) return t('time.justNow')
  if (s < 3600) return t('time.minutesAgo', { count: Math.round(s / 60) })
  if (s < 86_400) return t('time.hoursAgo', { count: Math.round(s / 3600) })
  return t('time.daysAgo', { count: Math.round(s / 86_400) })
}
