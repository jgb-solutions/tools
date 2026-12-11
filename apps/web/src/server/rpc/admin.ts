import { ORPCError, os } from '@orpc/server'
import * as z from 'zod'
import { parseDays, parseLookupFilters } from '@/lib/admin-filters'
import { TOOL_USE_EVENTS } from '@jgb/core/usage-events'
import { adminLogin, adminLogout, changePassword, getAccountInfo, getAdminStatus, signOutOtherSessions } from '../admin/auth'
import {
  exportLookupsCsv,
  getDomainDetail,
  getIsItDownData,
  getLookups,
  getOverview,
  getSystemInfo,
  getToolDetail,
  getVisitorLocations,
  purgeOldData,
  resetDomainStats,
} from '../admin/data'
import { readSession } from '../admin/session'
import { adminAccess } from '../admin-access'
import { requestScope, type RpcContext } from './context'

/**
 * Website-only admin procedures (not in the app's contract). Everything except status, login and
 * logout requires a valid admin session (the `signedIn` middleware). Only called in-process, by
 * the admin server functions (src/server/admin.functions.ts); not served over HTTP.
 */
const base = os
  .$context<RpcContext>()
  .use(requestScope)
  // Cloudflare Access first (src/server/admin-access.ts): server functions post to /_serverFn/…,
  // which the edge rule on /admin doesn't cover. Then the admin's own session (signedIn below).
  .use(async ({ context, next }) => {
    if (!(await adminAccess(context.req.headers)).ok) throw new ORPCError('FORBIDDEN', { message: 'Access denied.' })
    return next()
  })

const signedIn = base.use(async ({ context, next }) => {
  const admin = await readSession(context.req)
  if (!admin) throw new ORPCError('UNAUTHORIZED', { message: 'Sign in to the admin.' })
  return next({ context: { admin } })
})

// Inputs: the admin pages' lenient URL filters (same parsers as their validateSearch), or strict schemas.
const DaysInput = z.object({ days: z.number() }).transform(parseDays)
const LookupFiltersInput = z
  .object({ page: z.number(), q: z.string(), country: z.string(), status: z.string(), days: z.number() })
  .transform(parseLookupFilters)
const DomainInput = z.object({ domain: z.string().min(1).max(253) })
const DomainDetailInput = z.object({
  domain: z
    .string()
    .regex(/^[a-z0-9.-]{1,253}$/i)
    .transform((d) => d.toLowerCase()),
})
const ToolInput = z
  .object({ tool: z.string().refine((t) => t in TOOL_USE_EVENTS, 'Unknown tool.'), days: z.number() })
  .transform(({ tool, days }) => ({ tool, ...parseDays({ days }) }))
const PurgeInput = z.object({ target: z.enum(['checks', 'usage']), olderThanDays: z.number().int().min(7).max(3650) })
const LoginInput = z.object({
  username: z.string().transform((u) => u.trim().slice(0, 200)),
  password: z.string().transform((p) => p.slice(0, 500)),
})
const ChangePasswordInput = z.object({
  currentPassword: z.string().transform((p) => p.slice(0, 500)),
  newPassword: z.string().max(500),
})

export const adminRouter = {
  status: base.handler(({ context }) => getAdminStatus(context.req)),
  login: base.input(LoginInput).handler(({ context, input }) => adminLogin(context.req, input)),
  logout: base.handler(({ context }) => adminLogout(context.req)),
  account: {
    info: signedIn.handler(({ context }) => getAccountInfo(context.admin)),
    changePassword: signedIn.input(ChangePasswordInput).handler(({ context, input }) => changePassword(context.req, context.admin, input)),
    signOutOthers: signedIn.handler(({ context }) => signOutOtherSessions(context.admin)),
  },
  overview: signedIn.input(DaysInput).handler(({ input }) => getOverview(input)),
  locations: signedIn.input(DaysInput).handler(({ input }) => getVisitorLocations(input)),
  tool: signedIn.input(ToolInput).handler(({ input }) => getToolDetail(input)),
  isItDown: {
    data: signedIn.handler(() => getIsItDownData()),
    resetDomain: signedIn.input(DomainInput).handler(({ input }) => resetDomainStats(input)),
    domain: signedIn.input(DomainDetailInput).handler(({ input }) => getDomainDetail(input)),
    lookups: signedIn.input(LookupFiltersInput).handler(({ input }) => getLookups(input)),
    exportLookups: signedIn.input(LookupFiltersInput).handler(({ input }) => exportLookupsCsv(input)),
  },
  system: {
    info: signedIn.handler(() => getSystemInfo()),
    purge: signedIn.input(PurgeInput).handler(({ input }) => purgeOldData(input)),
  },
}
