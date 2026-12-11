import { createRpcClient, ORPCError } from '@jgb/core/rpc/client'
import type { Messages } from '@jgb/core/i18n'
import type { UsageEvent, UsageTool } from '@jgb/core/usage-events'
import type { Translator } from '@jgb-solutions/kit/i18n'
import { coreText } from './core-text'

/**
 * The website's RPC API (/api/rpc), called through the typed client from @jgb/core: every call is
 * checked against the shared contract at compile time and validated by the server, with the same
 * rate limits as the website. Point it at a local server in development with
 * EXPO_PUBLIC_API_URL=http://<your computer's Wi-Fi IP>:3000.
 */
export const API_URL = (process.env.EXPO_PUBLIC_API_URL ?? 'https://tools.jgb.solutions').replace(/\/$/, '')

export const rpc = createRpcClient({ origin: API_URL })

/** A message to show for a failed call: the server's own message, or a connection problem. */
export function errorMessage(error: unknown, t: Translator<Messages>): string {
  if (error instanceof ORPCError) return coreText(error.message, t)
  if (error instanceof TypeError) return t('errors.noConnection')
  return t('errors.generic')
}

/** Count a tool use (anonymous, daily totals only). Never blocks or throws. */
export function track<T extends UsageTool>(tool: T, event: UsageEvent<T>, dimension = '') {
  rpc.usage.track({ tool, event, dimension }).catch(() => {})
}
