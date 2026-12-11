import { RPC_PATH } from '@jgb/core/rpc/path'
import { RateLimitHandlerPlugin } from '@orpc/ratelimit'
import { onError } from '@orpc/server'
import { RPCHandler } from '@orpc/server/fetch'
import { RequestHeadersHandlerPlugin, ResponseHeadersHandlerPlugin } from '@orpc/server/plugins'
import { createFileRoute } from '@tanstack/react-router'
import { readRequestInfo } from '@/server/request-info'
import { reportRpcError } from '@/server/rpc/context'
import { toolsRouter } from '@/server/rpc/router'

const handler = new RPCHandler(toolsRouter, {
  plugins: [
    // context.reqHeaders / context.resHeaders for services (cookies, location headers).
    new RequestHeadersHandlerPlugin(),
    new ResponseHeadersHandlerPlugin(),
    // RateLimit-* and Retry-After headers from the ratelimit middleware.
    new RateLimitHandlerPlugin(),
  ],
  interceptors: [onError(reportRpcError)],
})

/**
 * Serves the tools router at /api/rpc/* (POST only, oRPC's default) for the mobile app (and other
 * typed clients). The website calls the same procedures in-process from its server functions. Browsers calling from another site are refused (Sec-Fetch-Site), like
 * Start's CSRF check on server functions; the app sends no such header.
 */
export const Route = createFileRoute('/api/rpc/$')({
  server: {
    handlers: {
      ANY: async ({ request }) => {
        if (request.headers.get('sec-fetch-site') === 'cross-site') return new Response('Forbidden', { status: 403 })
        const { matched, response } = await handler.handle(request, {
          prefix: RPC_PATH,
          context: { ip: readRequestInfo(request.headers, 'x-jgb-ip') },
        })
        return matched ? response : new Response('Not found', { status: 404 })
      },
    },
  },
})
