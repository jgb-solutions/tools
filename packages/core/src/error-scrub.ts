import type { ErrorReport } from './api'

/**
 * Privacy rules for error reports, shared by the website and the app. A report is only what's
 * needed to fix a bug: the error's name, message and stack, the page path (no query string or
 * fragment, which can hold what someone typed into a tool), the release and the platform. No
 * cookies, headers, IP, location, device name or user id. Reports are written to the server's logs
 * (Cloudflare Workers Logs, kept a few days) by the `errors.report` procedure.
 */

const MESSAGE_MAX = 500
const STACK_MAX = 4000

/** A URL or path without its query string and fragment. */
export function stripQuery(url: string): string {
  try {
    const u = new URL(url, 'https://tools.jgb.solutions')
    return /^https?:/.test(url) ? u.origin + u.pathname : u.pathname
  } catch {
    return url.split(/[?#]/)[0]
  }
}

/** Removes query strings and fragments from every URL inside a text (messages, stack traces). */
export function scrubText(text: string): string {
  return text.replace(/(\b(?:https?|file):\/\/[^\s?#)'"]*)[?#][^\s)'"]*/g, '$1')
}

/** The path to report: no query, and nothing from admin pages beyond "/admin". */
export function reportPath(path: string): string {
  const p = stripQuery(path)
  return /^\/admin(\/|$)/.test(p) ? '/admin' : p.slice(0, 200)
}

type Context = { source: ErrorReport['source']; path: string | null; release: string | null; platform: string | null }

/** Turns anything thrown into a scrubbed error report. */
export function toErrorReport(error: unknown, ctx: Context): ErrorReport {
  const err = error instanceof Error ? error : null
  const message = err ? err.message : typeof error === 'string' ? error : 'Non-error thrown'
  return {
    source: ctx.source,
    name: (err?.name ?? 'Error').slice(0, 100),
    message: scrubText(message).slice(0, MESSAGE_MAX),
    stack: err?.stack ? scrubText(err.stack).slice(0, STACK_MAX) : null,
    path: ctx.path === null ? null : reportPath(ctx.path),
    release: ctx.release?.slice(0, 64) || null,
    platform: ctx.platform?.slice(0, 40) || null,
  }
}

/** Errors that aren't ours or don't need fixing (browser extensions, a harmless layout warning). */
export function isNoise(report: ErrorReport): boolean {
  return (
    /ResizeObserver loop (limit exceeded|completed with undelivered notifications)/.test(report.message) ||
    /(chrome|moz|safari(-web)?)-extension:\/\//.test(report.stack ?? '')
  )
}
