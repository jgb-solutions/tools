import { ORPCError, os } from '@orpc/server'
import type { RequestHeadersHandlerPluginContext, ResponseHeadersHandlerPluginContext } from '@orpc/server/plugins'
import type { RequestScope } from '../request'

/**
 * The router's initial context. Over HTTP (/api/rpc) the request/response headers come from oRPC's
 * RequestHeaders/ResponseHeaders handler plugins; the website's server-side client
 * (src/server/rpc/client.server.ts) passes them itself. `ip` is resolved by TanStack Start in both cases.
 */
export type RpcContext = RequestHeadersHandlerPluginContext & ResponseHeadersHandlerPluginContext & { ip: string | null }

/** Turns the initial context into the RequestScope services take (context.req). */
export const requestScope = os.$context<RpcContext>().middleware(({ context, next }) => {
  const req: RequestScope = { headers: context.reqHeaders ?? new Headers(), resHeaders: context.resHeaders, ip: context.ip }
  return next({ context: { req } })
})

/** Errors that are part of normal use (bad input, sign-in needed, limits…), not worth reporting. */
const EXPECTED = new Set(['BAD_REQUEST', 'UNAUTHORIZED', 'FORBIDDEN', 'NOT_FOUND', 'TOO_MANY_REQUESTS'])

/**
 * Log an unexpected error. On Cloudflare, console output goes to Workers Logs with the request it
 * belongs to. Used by the /api/rpc handler and the in-process client.
 */
export function reportRpcError(error: unknown) {
  if (error instanceof ORPCError && EXPECTED.has(error.code)) return
  console.error(error)
}
