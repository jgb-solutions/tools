import { createRouterClient, type RouterClient } from '@orpc/server'
import { appendResponseHeader, getRequestHeaders } from '@tanstack/react-start/server'
import { readRequestInfo } from '../request-info'
import { reportRpcError } from './context'
import { router, type Router } from './router'

/**
 * The router called in-process (no HTTP request) by the website's server functions, with this
 * request's headers and IP. Cookies the procedures set are copied onto the response. Unexpected
 * errors are reported here; expected ones (bad input, limits…) pass through as typed ORPCErrors,
 * which src/start.ts carries back to the browser.
 */
export const rpc: RouterClient<Router> = createRouterClient(router, {
  context: () => {
    const reqHeaders = new Headers(getRequestHeaders())
    return { reqHeaders, resHeaders: new Headers(), ip: readRequestInfo(reqHeaders, 'x-jgb-ip') }
  },
  interceptors: [
    async ({ context, next }) => {
      try {
        return await next()
      } catch (error) {
        reportRpcError(error)
        throw error
      } finally {
        for (const cookie of context.resHeaders?.getSetCookie() ?? []) appendResponseHeader('set-cookie', cookie)
      }
    },
  ],
})
