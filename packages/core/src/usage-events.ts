import { THUMBNAIL_SITES } from './thumbnail-sites'

/**
 * Every usage event the app may record. We count tool usage, not page views. Counts are aggregated
 * per day with no device, IP or URL, so this list is the complete picture of what's tracked.
 * Dimensions must be low-cardinality, non-personal values (e.g. a platform name).
 */
const USAGE_EVENTS = {
  text: { open_chat: ['whatsapp', 'telegram', 'signal', 'sms', 'viber'], copy_link: ['whatsapp', 'telegram', 'signal', 'sms', 'viber'] },
  'is-it-down': { check: ['up', 'down', 'unreachable'], clear_history: [] },
  qr: {
    download: ['url', 'text', 'wifi', 'whatsapp', 'email', 'phone', 'contact'],
    copy: ['url', 'text', 'wifi', 'whatsapp', 'email', 'phone', 'contact'],
    // A code was read (the camera or an image); the dimension is what kind it was, never its content.
    scan: ['url', 'wifi', 'email', 'phone', 'sms', 'contact', 'geo', 'text'],
  },
  youtube: {
    lookup: [],
    download: ['maxresdefault', 'sddefault', 'hqdefault', 'mqdefault', 'default'],
    clear_history: [],
    // Thumbnail (the tool's id stays 'youtube'): which site a lookup was for, and downloads through our server.
    site: [...THUMBNAIL_SITES, 'unsupported'],
    proxy_download: THUMBNAIL_SITES,
  },
  password: { copy: ['password', 'passphrase'] },
  ip: { lookup: [], copy: [] },
  image: { compress: ['jpeg', 'webp', 'png'], download_zip: [] },
  'link-preview': { check: ['ok', 'warnings', 'error'], clear_history: [] },
  'word-counter': { copy: [], clear: [] },
  // check: once per visit, when the first text is checked (never the text itself). fix: the issue's group.
  proofreader: { check: [], fix: ['spelling', 'grammar', 'punctuation', 'style'], fix_all: [], copy: [] },
} as const satisfies Record<string, Record<string, readonly string[]>>

export type UsageTool = keyof typeof USAGE_EVENTS
export type UsageEvent<T extends UsageTool> = keyof (typeof USAGE_EVENTS)[T] & string

/**
 * The events that count as "someone used the tool". These feed the Overview totals, the daily chart
 * and the location breakdown. (Housekeeping events like clear_history are counted but aren't uses.)
 */
export const TOOL_USE_EVENTS: Record<UsageTool, readonly string[]> = {
  text: ['open_chat', 'copy_link'],
  'is-it-down': ['check'],
  qr: ['download', 'copy', 'scan'],
  youtube: ['lookup'],
  password: ['copy'],
  ip: ['lookup'],
  image: ['compress'],
  'link-preview': ['check'],
  'word-counter': ['copy'],
  proofreader: ['check'],
}

export const isToolUse = (tool: string, event: string) =>
  (TOOL_USE_EVENTS as Record<string, readonly string[]>)[tool]?.includes(event) ?? false

export function isValidUsageEvent(tool: string, event: string, dimension: string): boolean {
  const events = (USAGE_EVENTS as Record<string, Record<string, readonly string[]>>)[tool]
  const dims = events?.[event]
  if (!dims) return false
  return dims.length === 0 ? dimension === '' : dims.includes(dimension)
}
