import { contract } from '@jgb/core/rpc/contract'
import { ratelimit } from '@orpc/ratelimit'
import { implement } from '@orpc/server'
import { getDb } from '@/db'
import { checkHistory, clearCheckHistory, runSiteCheck } from '../check-site.server'
import { logErrorReports } from '../errors.server'
import { clearRecentLinks, recentLinks, runLinkPreview } from '../link-preview.server'
import { readMyIp } from '../my-ip.server'
import {
  clearRecentThumbnails,
  clearRecentVideos,
  recentThumbnails,
  recentVideos,
  saveRecentThumbnail,
  saveRecentVideo,
} from '../recent-thumbnails.server'
import { registerPushDevice, unregisterPushDevice } from '../push.server'
import { limiters, rateLimitKey } from '../rate-limit'
import { downloadThumbnail, runThumbnailLookup } from '../thumbnail.server'
import { trackUsageEvent } from '../usage.server'
import { adminRouter } from './admin'
import { requestScope, type RpcContext } from './context'

/**
 * The RPC routers. Handlers only call services; inputs are validated against their schemas before
 * a handler runs, and rate limits are oRPC's ratelimit() middleware.
 *
 * - `toolsRouter` implements the shared contract (packages/core/src/rpc/contract.ts). The mobile
 *   app calls it over HTTP at /api/rpc (src/routes/api/rpc.$.ts).
 * - `router` adds the website-only admin procedures. The website's server functions
 *   (src/server/*.functions.ts) call it in-process (src/server/rpc/client.server.ts), so the website
 *   and the app run the same logic. Admin is not served over HTTP.
 */
const tools = implement(contract).$context<RpcContext>().use(requestScope)

/** oRPC's rate limit middleware with our D1-backed limiter, keyed by the caller's hashed IP. */
const limit = (bucket: keyof typeof limiters) =>
  ratelimit<RpcContext, unknown>({ limiter: limiters[bucket], key: ({ context }) => rateLimitKey(bucket, context.ip) })

export const toolsRouter = tools.router({
  isItDown: {
    check: tools.isItDown.check
      .use(limit('check'))
      .handler(({ context, input }) => runSiteCheck(context.req, input.url, { remember: input.remember })),
    history: {
      list: tools.isItDown.history.list.handler(({ context }) => checkHistory(context.req)),
      clear: tools.isItDown.history.clear.handler(({ context }) => clearCheckHistory(context.req)),
    },
  },
  linkPreview: {
    check: tools.linkPreview.check
      .use(limit('preview'))
      .handler(({ context, input }) => runLinkPreview(context.req, input.url, { remember: input.remember })),
    recent: {
      list: tools.linkPreview.recent.list.handler(({ context }) => recentLinks(context.req)),
      clear: tools.linkPreview.recent.clear.handler(({ context }) => clearRecentLinks(context.req)),
    },
  },
  youtube: {
    recent: {
      list: tools.youtube.recent.list.handler(({ context }) => recentVideos(context.req)),
      save: tools.youtube.recent.save.use(limit('youtube')).handler(({ context, input }) => saveRecentVideo(context.req, input)),
      clear: tools.youtube.recent.clear.handler(({ context }) => clearRecentVideos(context.req)),
    },
  },
  thumbnail: {
    lookup: tools.thumbnail.lookup.use(limit('thumbnail')).handler(({ context, input }) => runThumbnailLookup(context.req, input.url)),
    image: tools.thumbnail.image.use(limit('thumbnailImage')).handler(({ context, input }) => downloadThumbnail(context.req, input)),
    recent: {
      list: tools.thumbnail.recent.list.handler(({ context }) => recentThumbnails(context.req)),
      save: tools.thumbnail.recent.save.use(limit('youtube')).handler(({ context, input }) => saveRecentThumbnail(context.req, input)),
      clear: tools.thumbnail.recent.clear.handler(({ context }) => clearRecentThumbnails(context.req)),
    },
  },
  myIp: {
    get: tools.myIp.get.handler(({ context }) => readMyIp(context.req)),
  },
  usage: {
    track: tools.usage.track.use(limit('usage')).handler(({ context, input }) => trackUsageEvent(context.req, input)),
  },
  errors: {
    report: tools.errors.report.use(limit('errors')).handler(({ input }) => logErrorReports(input)),
  },
  push: {
    register: tools.push.register.use(limit('push')).handler(async ({ input }) => registerPushDevice(await getDb(), input)),
    unregister: tools.push.unregister.use(limit('push')).handler(async ({ input }) => unregisterPushDevice(await getDb(), input.token)),
  },
})

export const router = { ...toolsRouter, admin: adminRouter }

export type Router = typeof router
