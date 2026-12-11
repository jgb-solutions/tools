import { es } from './guides/es'
import { fr } from './guides/fr'
import type { SiteLocale } from './site-locales'
import { type Guide, type GuideSource, GUIDES, guideFrom } from './tool-guides'
import type { ToolId } from './tools'

/**
 * The how-to guides in the app's three languages. Separate from tool-guides.ts so the website, which
 * only shows English on tool pages, keeps them out of those pages' code (/guides and the app use them). Each translation has the English guide's
 * shape step for step (tool-guides-i18n.test.ts), and names buttons exactly as the translated app
 * shows them (packages/core/src/messages).
 */
const BY_LOCALE: Record<SiteLocale, Record<ToolId, GuideSource>> = { en: GUIDES, fr, es }

/** The guide for one tool in one language, worded for the website or the app. */
export function localizedGuide(id: ToolId, platform: 'web' | 'app', locale: SiteLocale): Guide {
  return guideFrom(BY_LOCALE[locale][id], platform)
}

export { BY_LOCALE as GUIDES_BY_LOCALE }
