import * as z from 'zod'
import type { ImageInfo, Issue, PageMeta } from './link-meta'
import { SITE_LOCALES } from './site-locales'
import { isValidUsageEvent } from './usage-events'
import { THUMBNAIL_SITES } from './thumbnail-sites'
import { VIDEO_ID_RE } from './youtube'

/**
 * Inputs and results of the server-backed tools, as zod schemas. The RPC contract
 * (./rpc/contract.ts) uses them for runtime validation; the types below come from the same schemas,
 * so the website, the app and the server can't drift apart.
 */

/** A URL typed by a visitor: non-empty, at most 2048 characters (checked and normalized server-side). */
export const UrlInputSchema = z.string().trim().min(1, 'A URL is required.').max(2048, 'URL is too long.')

// ── Is It Down? ─────────────────────────────────────────────────────────────

/** Global stats for the checked domain across all users. */
export const DomainSummarySchema = z.object({ checks: z.number(), upPercent: z.number(), lastDownAt: z.string().nullable() })
export type DomainSummary = z.infer<typeof DomainSummarySchema>

export const CheckResultSchema = z.discriminatedUnion('status', [
  z.object({
    status: z.enum(['up', 'down']),
    url: z.string(),
    finalUrl: z.string(),
    httpStatus: z.number(),
    responseMs: z.number(),
    domain: DomainSummarySchema.optional(),
  }),
  z.object({
    status: z.literal('unreachable'),
    url: z.string(),
    error: z.string(),
    responseMs: z.number(),
    domain: DomainSummarySchema.optional(),
  }),
])
export type CheckResult = z.infer<typeof CheckResultSchema>

/** One row of this browser's "Recent checks" (website only). */
export const HistoryEntrySchema = z.object({ url: z.string(), status: z.enum(['up', 'down', 'unreachable']), checkedAt: z.string() })
export type HistoryEntry = z.infer<typeof HistoryEntrySchema>

// ── Link Preview ────────────────────────────────────────────────────────────

const nullableString = z.string().nullable()

export const PageMetaSchema: z.ZodType<PageMeta> = z.object({
  title: nullableString,
  description: nullableString,
  canonical: nullableString,
  favicon: nullableString,
  lang: nullableString,
  themeColor: nullableString,
  og: z.object({
    title: nullableString,
    description: nullableString,
    image: nullableString,
    imageAlt: nullableString,
    type: nullableString,
    url: nullableString,
    siteName: nullableString,
  }),
  twitter: z.object({
    card: nullableString,
    title: nullableString,
    description: nullableString,
    image: nullableString,
    site: nullableString,
  }),
  rawImage: nullableString,
  tags: z.array(z.object({ key: z.string(), value: z.string() })),
})

export const ImageInfoSchema: z.ZodType<ImageInfo> = z.object({
  url: z.string(),
  ok: z.boolean(),
  width: z.number().nullable(),
  height: z.number().nullable(),
  bytes: z.number().nullable(),
  type: nullableString,
  error: nullableString,
})

export const IssueSchema: z.ZodType<Issue> = z.object({ level: z.enum(['error', 'warn', 'info']), message: z.string() })

/** Overall result of a check. */
export const VerdictSchema = z.enum(['ok', 'warnings', 'error'])
export type Verdict = z.infer<typeof VerdictSchema>

export const LinkPreviewResultSchema = z.discriminatedUnion('status', [
  z.object({
    status: z.literal('ok'),
    url: z.string(),
    finalUrl: z.string(),
    httpStatus: z.number(),
    responseMs: z.number(),
    meta: PageMetaSchema,
    image: ImageInfoSchema.nullable(),
    issues: z.array(IssueSchema),
    verdict: VerdictSchema,
  }),
  z.object({ status: z.literal('error'), url: z.string(), error: z.string() }),
])
export type LinkPreviewResult = z.infer<typeof LinkPreviewResultSchema>

/** One of this browser's recent Link Preview checks (website only). */
export const RecentLinkSchema = z.object({ url: z.string(), title: z.string().nullable(), verdict: VerdictSchema, at: z.string() })
export type RecentLink = z.infer<typeof RecentLinkSchema>

// ── What's My IP ────────────────────────────────────────────────────────────

/** The caller's address and approximate location (never stored). */
export const MyIpSchema = z.object({
  ip: z.string().nullable(),
  version: z.union([z.literal(4), z.literal(6)]).nullable(),
  /** Loopback/private range, e.g. when running locally. */
  local: z.boolean(),
  country: z.string().nullable(),
  region: z.string().nullable(),
  city: z.string().nullable(),
  timezone: z.string().nullable(),
})
export type MyIp = z.infer<typeof MyIpSchema>

// ── Thumbnail (YouTube) ────────────────────────────────────────────────────

const optionalText = (max: number) =>
  z
    .string()
    .nullish()
    .transform((v) => (v?.trim() ? v.trim().slice(0, max) : null))

export const VideoIdSchema = z.string().regex(VIDEO_ID_RE, 'Invalid video id.')

/** A video to remember in this browser's recent list (website only). */
export const SaveVideoSchema = z.object({ id: VideoIdSchema, title: optionalText(200), channel: optionalText(120) })

export const RecentVideoSchema = z.object({ id: z.string(), title: z.string().nullable(), channel: z.string().nullable(), at: z.string() })
export type RecentVideo = z.infer<typeof RecentVideoSchema>

// ── Thumbnail (YouTube, Vimeo, TikTok and more) ──────────────────────────────

export const ThumbnailSiteSchema = z.enum(THUMBNAIL_SITES)

export const ThumbnailImageSchema = z.object({
  /** On one of the sites' image hosts (isThumbnailImageHost); the download proxy fetches only those. */
  url: z.string(),
  width: z.number().nullable(),
  height: z.number().nullable(),
  label: z.string(),
})
export type ThumbnailImage = z.infer<typeof ThumbnailImageSchema>

export const ThumbnailResultSchema = z.discriminatedUnion('status', [
  z.object({
    status: z.literal('ok'),
    site: ThumbnailSiteSchema,
    /** The video or post id on that site (used for file names). */
    id: z.string(),
    title: z.string().nullable(),
    author: z.string().nullable(),
    /** Largest first. */
    images: z.array(ThumbnailImageSchema).min(1),
  }),
  /** The link isn't from a supported site (or has no video or post in it). */
  z.object({ status: z.literal('unsupported') }),
  /** A supported site, but it has no such video or post, or it is private. */
  z.object({ status: z.literal('not_found'), site: ThumbnailSiteSchema }),
  /** The site didn't answer in time or answered with an error; trying again may work. */
  z.object({ status: z.literal('error'), site: ThumbnailSiteSchema, message: z.string() }),
])
export type ThumbnailResult = z.infer<typeof ThumbnailResultSchema>

/**
 * One entry of this browser's Recent thumbnails (any site). Only the site, the video or post id, a
 * clean link to it (to look it up again), its title and author: never an image address, since some
 * sites' image links expire.
 */
export const RecentThumbnailSchema = z.object({
  site: ThumbnailSiteSchema,
  id: z.string(),
  link: z.string(),
  title: z.string().nullable(),
  author: z.string().nullable(),
  at: z.string(),
})
export type RecentThumbnail = z.infer<typeof RecentThumbnailSchema>

/** Remember a looked-up link; the server finds the site and id in it and rebuilds a clean link. */
export const SaveThumbnailSchema = z.object({
  link: z.string().trim().min(1).max(2048),
  title: optionalText(200),
  author: optionalText(120),
})

export const ThumbnailImageInputSchema = z.object({
  url: z.string().trim().max(2048),
  /** File name for the download; cleaned on the server. */
  name: z.string().trim().max(120).default('thumbnail'),
})

// ── Usage counts ────────────────────────────────────────────────────────────

/** An anonymous usage event; only events listed in usage-events.ts are accepted. */
export const UsageEventInputSchema = z
  .object({ tool: z.string().max(40), event: z.string().max(40), dimension: z.string().max(40).default('') })
  .refine((e) => isValidUsageEvent(e.tool, e.event, e.dimension), 'Unknown usage event.')

// ── Error reports ───────────────────────────────────────────────────────────

/**
 * A browser or app error, already scrubbed (@jgb/core/error-scrub): no query strings, no personal
 * data. Logged by the server into Workers Logs; never stored in the database.
 */
export const ErrorReportSchema = z.object({
  source: z.enum(['web', 'app']),
  name: z.string().max(100),
  message: z.string().max(500),
  stack: z.string().max(4000).nullable(),
  path: z.string().max(200).nullable(),
  release: z.string().max(64).nullable(),
  platform: z.string().max(40).nullable(),
})
export type ErrorReport = z.infer<typeof ErrorReportSchema>

/** An Expo push token, as expo-notifications' getExpoPushTokenAsync returns it. */
export const PushTokenSchema = z.string().regex(/^(ExponentPushToken|ExpoPushToken)\[[A-Za-z0-9_-]{10,200}\]$/, 'Not an Expo push token.')

/**
 * Turn the app's push notes on (or refresh them) for one device: its token and the language the
 * notes should be written in. Nothing else about the device or person is sent or stored.
 */
export const PushRegisterSchema = z.object({
  token: PushTokenSchema,
  locale: z.enum(SITE_LOCALES),
  platform: z.enum(['android', 'ios']),
})
export type PushRegister = z.infer<typeof PushRegisterSchema>
