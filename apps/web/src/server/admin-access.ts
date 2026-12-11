import { accessSettingsFromEnv, verifyAccess, type AccessResult, type AccessSettings } from './access'
import { isDevOrTest } from './test-mode'

/**
 * The Cloudflare Access check for the admin (src/server/access.ts). Access guards /admin page loads at
 * Cloudflare's edge, but the admin's data comes through server functions (/_serverFn/…), which the
 * edge rule doesn't cover, and the workers.dev and preview addresses aren't behind Access at all. So
 * the Worker checks Access's token itself on every /admin page (src/server.ts) and every admin
 * procedure (src/server/rpc/admin.ts), before the admin's own password session.
 *
 * Settings: ACCESS_TEAM_DOMAIN and ACCESS_AUD (wrangler.jsonc vars, not secrets). Fails closed:
 * without them, or with any token problem, nobody gets in. The only exception is `vite dev` on your
 * machine, which has no Access in front of it. Failures are logged with their reason, never the token.
 */
let settings: AccessSettings | null | undefined

export async function adminAccess(headers: Headers): Promise<AccessResult> {
  if (import.meta.env?.DEV) return { ok: true, email: null }
  settings ??= accessSettingsFromEnv(process.env, isDevOrTest())
  const result = await verifyAccess(headers, settings)
  if (!result.ok) console.warn(JSON.stringify({ event: 'access-denied', reason: result.reason }))
  return result
}
