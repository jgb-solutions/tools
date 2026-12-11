import type { Translator } from '@jgb-solutions/kit/i18n'
import type { SiteLocale } from './site-locales'
import type { Messages } from './i18n'
import { type ToolId, toolInfoById } from './tools'

/**
 * What the app's push notes announce. Add an entry here in the change that ships the tool or language in the app;
 * the Worker's daily cron (apps/web/src/server/push-round.server.ts) sends every entry not sent yet
 * in one note, at most once every PUSH_EVERY_DAYS days. An entry older than ANNOUNCE_WITHIN_DAYS is
 * never sent (old news). Entries are never removed or renamed: their id is how a send is remembered.
 */
export type Announcement = {
  /** Stable and unique, e.g. 'tool:proofreader'. */
  id: string
  /** The day it shipped in the app (YYYY-MM-DD, UTC); nothing is sent before that day. */
  date: string
} & ({ kind: 'tool'; tool: ToolId } | { kind: 'language'; locale: SiteLocale })

export const ANNOUNCEMENTS: readonly Announcement[] = []

/** At most one note in this many days. */
export const PUSH_EVERY_DAYS = 7
/** Entries older than this are never sent. */
export const ANNOUNCE_WITHIN_DAYS = 14

const DAY_MS = 86_400_000

/**
 * The entries to send now, or none: nothing when a note went out less than PUSH_EVERY_DAYS ago,
 * otherwise every entry that has shipped, is recent enough and was never sent.
 */
export function dueAnnouncements(
  announcements: readonly Announcement[],
  sentIds: ReadonlySet<string>,
  lastSentAt: number | null,
  now: number,
): Announcement[] {
  if (lastSentAt !== null && now - lastSentAt < PUSH_EVERY_DAYS * DAY_MS) return []
  const today = new Date(now).toISOString().slice(0, 10)
  const oldest = new Date(now - ANNOUNCE_WITHIN_DAYS * DAY_MS).toISOString().slice(0, 10)
  return announcements.filter((a) => !sentIds.has(a.id) && a.date <= today && a.date >= oldest)
}

export type PushNote = {
  title: string
  body: string
  /** The app screen a tap opens (an expo-router path). */
  url: string
}

/** The note for these entries in one language: one entry gets its own words, several are listed. */
export function pushNote(items: readonly Announcement[], t: Translator<Messages>): PushNote {
  const name = (a: Announcement) => (a.kind === 'tool' ? t(`tools.${a.tool}.name`) : t(`language.names.${a.locale}`))
  const [first] = items
  if (items.length === 1 && first?.kind === 'tool')
    return { title: t('push.newTool', { name: name(first) }), body: t(`tools.${first.tool}.description`), url: toolUrl(first.tool) }
  if (items.length === 1 && first?.kind === 'language')
    return { title: t('push.newLanguage', { language: name(first) }), body: t('push.newLanguageText'), url: '/language' }
  return { title: t('push.newSeveral'), body: items.map(name).join(', '), url: '/' }
}

function toolUrl(tool: ToolId): string {
  return toolInfoById(tool).path
}
