import type { InferClientInputs } from '@orpc/client'
import { createServerFn } from '@tanstack/react-start'
import { rpc } from './rpc/client.server'

/**
 * The admin pages' server functions. Each one calls the matching admin oRPC procedure in-process
 * (src/server/rpc/admin.ts), which checks the session and validates the input. The validators only
 * type the input.
 */
type Input = InferClientInputs<typeof rpc>['admin']

export const getAdminStatus = createServerFn({ method: 'GET' }).handler(() => rpc.admin.status())
export const adminLogin = createServerFn({ method: 'POST' })
  .validator((data: Input['login']) => data)
  .handler(({ data }) => rpc.admin.login(data))
export const adminLogout = createServerFn({ method: 'POST' }).handler(() => rpc.admin.logout())

export const getAccountInfo = createServerFn({ method: 'GET' }).handler(() => rpc.admin.account.info())
export const changePassword = createServerFn({ method: 'POST' })
  .validator((data: Input['account']['changePassword']) => data)
  .handler(({ data }) => rpc.admin.account.changePassword(data))
export const signOutOtherSessions = createServerFn({ method: 'POST' }).handler(() => rpc.admin.account.signOutOthers())

export const getOverview = createServerFn({ method: 'GET' })
  .validator((data: Input['overview']) => data)
  .handler(({ data }) => rpc.admin.overview(data))
export const getVisitorLocations = createServerFn({ method: 'GET' })
  .validator((data: Input['locations']) => data)
  .handler(({ data }) => rpc.admin.locations(data))
export const getToolDetail = createServerFn({ method: 'GET' })
  .validator((data: Input['tool']) => data)
  .handler(({ data }) => rpc.admin.tool(data))

export const getIsItDownData = createServerFn({ method: 'GET' }).handler(() => rpc.admin.isItDown.data())
export const resetDomainStats = createServerFn({ method: 'POST' })
  .validator((data: Input['isItDown']['resetDomain']) => data)
  .handler(({ data }) => rpc.admin.isItDown.resetDomain(data))
export const getDomainDetail = createServerFn({ method: 'GET' })
  .validator((data: Input['isItDown']['domain']) => data)
  .handler(({ data }) => rpc.admin.isItDown.domain(data))
export const getLookups = createServerFn({ method: 'GET' })
  .validator((data: Input['isItDown']['lookups']) => data)
  .handler(({ data }) => rpc.admin.isItDown.lookups(data))
export const exportLookups = createServerFn({ method: 'POST' })
  .validator((data: Input['isItDown']['exportLookups']) => data)
  .handler(({ data }) => rpc.admin.isItDown.exportLookups(data))

export const getSystemInfo = createServerFn({ method: 'GET' }).handler(() => rpc.admin.system.info())
export const purgeOldData = createServerFn({ method: 'POST' })
  .validator((data: Input['system']['purge']) => data)
  .handler(({ data }) => rpc.admin.system.purge(data))
