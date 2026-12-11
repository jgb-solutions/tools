import { oc } from '@orpc/contract'
import * as z from 'zod'
import {
  CheckResultSchema,
  ErrorReportSchema,
  HistoryEntrySchema,
  LinkPreviewResultSchema,
  MyIpSchema,
  PushRegisterSchema,
  PushTokenSchema,
  RecentLinkSchema,
  RecentThumbnailSchema,
  RecentVideoSchema,
  SaveThumbnailSchema,
  SaveVideoSchema,
  ThumbnailImageInputSchema,
  ThumbnailResultSchema,
  UrlInputSchema,
  UsageEventInputSchema,
} from '../api'

/**
 * The RPC contract (oRPC v2, contract-first): every tool procedure the website and the mobile app
 * can call, with input and output schemas and typed errors. apps/web implements it
 * (src/server/rpc/router.ts) and serves it at /api/rpc; clients get full types from it through
 * ./client.ts without importing server code. The admin procedures are website-only and live in
 * apps/web, outside this contract.
 *
 * Always declare .output (otherwise clients see `unknown`). Once the app is released, its versions
 * keep calling these procedures: extend inputs and outputs, never change or remove them; add new
 * procedures for new needs.
 */

/** Sent by the rate limit middleware (@orpc/ratelimit); `reset` is when the limit lifts (ms since epoch). */
const TooManyRequestsData = z.object({
  limit: z.number().optional(),
  remaining: z.number().optional(),
  reset: z.number().optional(),
})
const rateLimited = oc.errors({ TOO_MANY_REQUESTS: { message: 'Too many requests.', data: TooManyRequestsData } })

/** Whether to keep the result in this browser's recent list (website only; needs the device cookie). */
const remember = z.boolean().default(false)

export const contract = {
  isItDown: {
    /** Check whether a site responds, with the domain's global stats. */
    check: rateLimited.input(z.object({ url: UrlInputSchema, remember })).output(CheckResultSchema),
    history: {
      /** This browser's most recent checks, one per URL. */
      list: oc.output(z.array(HistoryEntrySchema)),
      clear: oc.output(z.void()),
    },
  },
  linkPreview: {
    /** Fetch a page like a social app's crawler, check its share tags and image. `recent` is the updated list when remembered. */
    check: rateLimited
      .input(z.object({ url: UrlInputSchema, remember }))
      .output(z.object({ result: LinkPreviewResultSchema, recent: z.array(RecentLinkSchema).nullable() })),
    recent: {
      list: oc.output(z.array(RecentLinkSchema)),
      clear: oc.output(z.void()),
    },
  },
  youtube: {
    recent: {
      list: oc.output(z.array(RecentVideoSchema)),
      /** Remember a looked-up video (newest first, de-duplicated) and count the lookup. */
      save: rateLimited.input(SaveVideoSchema).output(z.array(RecentVideoSchema)),
      clear: oc.output(z.void()),
    },
  },
  thumbnail: {
    /** Find a video's or post's thumbnails on a supported site (YouTube, Vimeo, TikTok…). Never throws for a bad link: see `status`. */
    lookup: rateLimited.input(z.object({ url: UrlInputSchema })).output(ThumbnailResultSchema),
    /** Download one thumbnail through our server (only from the supported sites' image hosts), named for saving. */
    image: rateLimited.input(ThumbnailImageInputSchema).output(z.instanceof(File)),
    /** This device's Recent thumbnails, from every site (newest first, at most 12). */
    recent: {
      list: oc.output(z.array(RecentThumbnailSchema)),
      /** Remember a looked-up link (newest first, de-duplicated). A link from an unsupported site is ignored. */
      save: rateLimited.input(SaveThumbnailSchema).output(z.array(RecentThumbnailSchema)),
      clear: oc.output(z.void()),
    },
  },
  myIp: {
    /** The caller's IP address and approximate location, computed per request and never stored. */
    get: oc.output(MyIpSchema),
  },
  usage: {
    /** Count one anonymous usage event. */
    track: rateLimited.input(UsageEventInputSchema).output(z.void()),
  },
  errors: {
    /** Log errors from the website or the app (up to 10 per call) for the server's logs. */
    report: rateLimited.input(z.array(ErrorReportSchema).min(1).max(10)).output(z.void()),
  },
  push: {
    /** The app's push notes: turn them on (or refresh the token and language) for this device. */
    register: rateLimited.input(PushRegisterSchema).output(z.void()),
    /** Turn them off: forget this device's token. */
    unregister: rateLimited.input(z.object({ token: PushTokenSchema })).output(z.void()),
  },
}
