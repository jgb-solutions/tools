/**
 * What a service needs to know about the current request: its headers, where to put response
 * headers (cookies), and the caller's IP. Built by the RPC layer (src/server/rpc/context.ts) from
 * oRPC's request/response headers plugins, so services never read framework globals and can be
 * called the same way from /api/rpc, from the website's server-side client and from tests.
 */
export type RequestScope = {
  headers: Headers
  /** Response headers to add (e.g. Set-Cookie). Absent when nothing can be sent back. */
  resHeaders?: Headers
  /** The caller's IP (Cloudflare's connecting IP, see request-info.ts), or null if unknown. */
  ip: string | null
}
