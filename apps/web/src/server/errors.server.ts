import type { ErrorReport } from '@jgb/core/api'
import { isNoise, reportPath, scrubText } from '@jgb/core/error-scrub'

/**
 * Errors from browsers and the app, written to the server's logs (Cloudflare Workers Logs, where
 * server errors also land), one JSON line each so the dashboard can filter on `source`, `name` or
 * `path`. Never stored in the database. Inputs are already validated; scrubbed again here so a
 * client that skipped the rules can't put a query string in the logs.
 */
export function logErrorReports(reports: ErrorReport[]): void {
  for (const r of reports) {
    const report = { ...r, message: scrubText(r.message), stack: r.stack && scrubText(r.stack), path: r.path && reportPath(r.path) }
    if (isNoise(report)) continue
    console.error(JSON.stringify({ type: 'client-error', ...report }))
  }
}
