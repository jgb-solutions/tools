import type { Catalog } from '@jgb-solutions/kit/i18n'
import type { en } from './messages/en'
import type { SiteLocale } from './site-locales'

/**
 * The interface text in three languages (English, French and Spanish; Haitian
 * Creole dropped), shared by the mobile app and the website. English (messages/en.ts) is the source:
 * fr and es must have exactly its keys (a type error otherwise, and messages.test.ts checks
 * placeholders and empty strings). The rules (negotiation, `t`, plurals) come from
 * @jgb-solutions/kit/i18n, as in the public starter (docs/I18N.md there).
 */
export type Messages = typeof en
export type Translation = Catalog<Messages>

/** One language's catalog, in its own chunk (for the website: a page downloads only its language). */
export function loadMessages(locale: SiteLocale): Promise<Translation> {
  switch (locale) {
    case 'fr':
      return import('./messages/fr').then((m) => m.fr)
    case 'es':
      return import('./messages/es').then((m) => m.es)
    default:
      return import('./messages/en').then((m) => m.en)
  }
}
