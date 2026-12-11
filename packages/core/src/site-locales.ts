import { alternates, type Locale, localeFromPath, negotiate, stripLocale } from '@jgb-solutions/kit/i18n'

/**
 * Tools' languages: English, French and Spanish, on the website and in the app.
 * Haitian Creole is dropped: /ht/… addresses are no longer pages (a 404, no
 * redirect), and a phone or browser set to Creole gets French, then English. kit/i18n still knows
 * four languages, so Tools goes through these wrappers instead of its LOCALES, negotiate and
 * localeFromPath.
 */
export const SITE_LOCALES = ['en', 'fr', 'es'] as const satisfies readonly Locale[]
export type SiteLocale = (typeof SITE_LOCALES)[number]

export const isSiteLocale = (value: unknown): value is SiteLocale => SITE_LOCALES.some((locale) => locale === value)

/** The language of a path: /fr or /es, else English (so /ht/… is an English address, which no route matches). */
export function siteLocaleFromPath(path: string): SiteLocale {
  const locale = localeFromPath(path)
  return isSiteLocale(locale) ? locale : 'en'
}

/** The path without its /fr or /es prefix; any other path as it is. */
export function stripSiteLocale(path: string): string {
  return siteLocaleFromPath(path) === 'en' ? path : stripLocale(path)
}

/** hreflang alternates: one per language, then x-default (English). */
export function siteAlternates(path: string, origin: string): { hreflang: string; href: string }[] {
  return alternates(path, origin).filter((alternate) => alternate.hreflang === 'x-default' || isSiteLocale(alternate.hreflang))
}

/**
 * The language an Accept-Language header (or a phone's language list, comma-joined) prefers. Haitian
 * Creole counts as French, its place in the list kept.
 */
export function negotiateSite(acceptLanguage: string | null | undefined): SiteLocale {
  const asFrench = (acceptLanguage ?? '')
    .split(',')
    .map((part) => part.replace(/^(\s*)ht(?=-|;|\s|$)(-[^;,\s]*)?/i, '$1fr'))
    .join(',')
  const locale = negotiate(asFrench || null)
  return isSiteLocale(locale) ? locale : 'en'
}
