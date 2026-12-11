import { stripSiteLocale } from '@jgb/core/site-locales'

/**
 * Pages whose French and Spanish versions are translated (web i18n, 2026-12-06). Until a page
 * is here, its /fr and /es addresses still work but are `noindex, follow`, aren't in the
 * sitemap or hreflang, and a first visit isn't moved to them (lib/locale-cookie.ts).
 */
const TRANSLATED = new Set<string>(['/', '/guides', '/privacy', '/terms', '/contact'])

/** Whether a page (any language's address) is translated. */
export const isTranslated = (path: string) => TRANSLATED.has(stripSiteLocale(path.split(/[?#]/)[0] ?? '/'))
