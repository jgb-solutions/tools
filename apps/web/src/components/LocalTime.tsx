import { useSyncExternalStore } from 'react'

/**
 * Hydration-safe dates. The server renders in UTC but each visitor's browser uses their own time
 * zone, so rendering local dates directly makes server and client HTML disagree (React error #418).
 * These components render a stable UTC string during SSR + hydration, then switch to local time.
 */
const noopSubscribe = () => () => {}

/** false on the server and during hydration, true once the app is interactive in the browser. */
const useHydrated = () =>
  useSyncExternalStore(
    noopSubscribe,
    () => true,
    () => false,
  )

const DATE_TIME: Intl.DateTimeFormatOptions = { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' }
const DATE_ONLY: Intl.DateTimeFormatOptions = { year: 'numeric', month: 'short', day: 'numeric' }
const FULL: Intl.DateTimeFormatOptions = { dateStyle: 'medium', timeStyle: 'short' }

/** The hover text: the full date and time, local once hydrated (never the raw ISO string). */
const fullText = (date: Date, hydrated: boolean) => (hydrated ? date.toLocaleString(undefined, FULL) : utcText(date))

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
const pad = (n: number) => String(n).padStart(2, '0')

/**
 * Locale-free UTC text for SSR + hydration. Built by hand on purpose: runtimes format the "same"
 * date differently (Bun: "Sep 27 at 07:39 PM", Node/Chrome: "Sep 27, 07:39 PM"), which alone would
 * break hydration.
 */
export function utcText(date: Date, dateOnly = false) {
  const day = `${MONTHS[date.getUTCMonth()]} ${date.getUTCDate()}`
  return dateOnly ? `${day}, ${date.getUTCFullYear()}` : `${day}, ${pad(date.getUTCHours())}:${pad(date.getUTCMinutes())} UTC`
}

/** "Sep 26, 07:39 PM" in the visitor's time zone (UTC until hydrated). */
export function LocalDateTime({ iso, dateOnly = false }: { iso: string | null; dateOnly?: boolean }) {
  const hydrated = useHydrated()
  if (!iso) return <>—</>
  const date = new Date(iso)
  const text = hydrated ? date.toLocaleString(undefined, dateOnly ? DATE_ONLY : DATE_TIME) : utcText(date, dateOnly)
  return (
    <time dateTime={iso} title={fullText(date, hydrated)}>
      {text}
    </time>
  )
}

export function timeAgo(iso: string | null) {
  if (!iso) return '—'
  const s = Math.round((Date.now() - new Date(iso).getTime()) / 1000)
  if (s < 60) return 'just now'
  if (s < 3600) return `${Math.floor(s / 60)}m ago`
  if (s < 86400) return `${Math.floor(s / 3600)}h ago`
  return `${Math.floor(s / 86400)}d ago`
}

/**
 * "5m ago". Server and browser compute it a few hundred ms apart and can land on either side of a
 * boundary ("59s" vs "1m"); that one-word difference is expected, so it's exempt from the check.
 */
export function TimeAgo({ iso }: { iso: string | null }) {
  const hydrated = useHydrated()
  if (!iso) return <>—</>
  return (
    <time dateTime={iso} title={fullText(new Date(iso), hydrated)} suppressHydrationWarning>
      {timeAgo(iso)}
    </time>
  )
}
