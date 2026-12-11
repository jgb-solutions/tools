import type { Catalog } from '@jgb-solutions/kit/i18n'
import type { legal } from './messages/legal/en'
import type { SiteLocale } from './site-locales'

/**
 * The website's legal pages (privacy, terms, contact) in English, French and Spanish. Kept out of
 * the main catalogs (./i18n.ts) so only these three pages download the long text, in their own
 * language. English (messages/legal/en.ts) is the source and prevails: the French and Spanish
 * pages say so (`frame.englishPrevails`).
 */
export type LegalMessages = typeof legal
export type LegalTranslation = Catalog<LegalMessages>

export function loadLegal(locale: SiteLocale): Promise<LegalTranslation> {
  switch (locale) {
    case 'fr':
      return import('./messages/legal/fr').then((m) => m.legal)
    case 'es':
      return import('./messages/legal/es').then((m) => m.legal)
    default:
      return import('./messages/legal/en').then((m) => m.legal)
  }
}
