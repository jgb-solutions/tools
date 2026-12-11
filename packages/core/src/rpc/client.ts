import { createORPCClient } from '@orpc/client'
import { RPCLink } from '@orpc/client/fetch'
import type { RouterContractClient } from '@orpc/contract'
import type { contract } from './contract'
import { RPC_PATH } from './path'

// Helpers for callers, so apps depend on this package only (not on @orpc/client directly).
export { isDefinedError, ORPCError, safe } from '@orpc/client'
export { rateLimitedFor, retryAfterSec, waitText } from './errors'
export { RPC_PATH } from './path'

export type RpcClient = RouterContractClient<typeof contract>

type Options = {
  /** The website's origin, e.g. https://tools.jgb.solutions or http://192.168.1.20:3000 in development. */
  origin: string
  /** Extra headers on every call (e.g. a sign-in token later). */
  headers?: Record<string, string>
}

/**
 * The typed RPC client for the tools: `rpc.isItDown.check({ url })` is checked against the contract
 * at compile time and the server validates every input at runtime. The mobile app and the E2E tests
 * use it. (The website calls the same procedures in-process from its server functions.)
 */
export function createRpcClient({ origin, headers = {} }: Options): RpcClient {
  return createORPCClient(new RPCLink({ origin, url: RPC_PATH, headers }))
}
