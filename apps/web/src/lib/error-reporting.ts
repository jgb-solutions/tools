import type { ErrorReport } from '@jgb/core/api'
import { isNoise, toErrorReport } from '@jgb/core/error-scrub'

/**
 * Browser error reporting, on the production site only. Errors are scrubbed (@jgb/core/error-scrub:
 * no query strings, nothing personal), batched for a moment, and sent to the server, which writes
 * them to Cloudflare Workers Logs next to the server's own errors. At most 10 per page view.
 */
const MAX_PER_PAGE = 10

const queue: ErrorReport[] = []
let reported = 0
let timer: ReturnType<typeof setTimeout> | undefined

/** Report an error caught by our own code (e.g. the root error screen). */
export function reportError(error: unknown) {
  if (!__PRODUCTION__ || typeof window === 'undefined' || reported >= MAX_PER_PAGE) return
  const report = toErrorReport(error, { source: 'web', path: window.location.pathname, release: __RELEASE__ || null, platform: null })
  if (isNoise(report)) return
  reported++
  queue.push(report)
  timer ??= setTimeout(send, 2000)
}

function send() {
  timer = undefined
  const batch = queue.splice(0)
  if (batch.length === 0) return
  // Loaded on first use, so pages without errors never download it.
  import('@/server/tools.functions')
    .then(({ reportErrors }) => reportErrors({ data: batch }))
    .catch(() => {
      // Offline or blocked: the site works the same without it.
    })
}

/** Catches errors no code handled. Called once by the browser entry (src/client.tsx). */
export function startErrorReporting() {
  if (!__PRODUCTION__ || typeof window === 'undefined') return
  window.addEventListener('error', (e) => reportError(e.error ?? e.message))
  window.addEventListener('unhandledrejection', (e) => reportError(e.reason))
}
