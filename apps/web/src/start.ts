import { ORPCError } from '@orpc/client'
import { createSerializationAdapter } from '@tanstack/react-router'
import { createCsrfMiddleware, createMiddleware, createStart } from '@tanstack/react-start'
import { createNonce } from '../security-headers'

/**
 * Server functions only accept calls from our own pages (Sec-Fetch-Site / Origin checks). Start
 * adds this by default, but only when an app has no start.ts, so it's listed here explicitly.
 * /api/rpc (the mobile app's door, which sends no Origin) has its own cross-site check.
 */
const csrfProtection = createCsrfMiddleware({ filter: ({ handlerType }) => handlerType === 'serverFn' })

/**
 * A nonce for the router (src/router.tsx), so the scripts Start renders carry a `nonce` attribute.
 * The Worker entry (src/server.ts) replaces it with a fresh one on every response and sends the
 * matching Content-Security-Policy, for prerendered pages and rendered ones alike.
 */
const contentSecurityPolicyNonce = createMiddleware().server(({ next }) => next({ context: { nonce: createNonce() } }))

/**
 * Server functions call the oRPC procedures, which fail with typed ORPCErrors (BAD_REQUEST,
 * TOO_MANY_REQUESTS with when the limit lifts…). This carries them to the browser as ORPCErrors,
 * code and data intact, so pages handle them like the app does (e.g. `rateLimitedFor`). Only what
 * oRPC already sends to clients crosses: code, message and data.
 */
const orpcErrors = createSerializationAdapter({
  key: 'orpc-error',
  test: (value): value is ORPCError<string, unknown> => value instanceof ORPCError,
  toSerializable: (error) => ({ code: error.code, message: error.message, data: JSON.stringify(error.data ?? null) }),
  fromSerializable: ({ code, message, data }) => new ORPCError(code, { message, data: JSON.parse(data) as unknown }),
})

export const startInstance = createStart(() => ({
  requestMiddleware: [csrfProtection, contentSecurityPolicyNonce],
  serializationAdapters: [orpcErrors],
}))
