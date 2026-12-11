import { type Locale, localizedPath } from '@jgb-solutions/kit/i18n'
import type { SiteLocale } from './site-locales'

/**
 * Keeps a path on this site: "//evil.com" or "/\evil.com" would leave it once used as an address.
 * Taking off a language prefix can make one ("/fr//evil.com" in English is "//evil.com"), so every
 * address built from a visitor's path goes through here.
 */
export function onSite(path: string): string {
  return path.replace(/^[\\/]+/, '/')
}

/** The same page in another language, always on this site. */
export function pathIn(path: string, locale: Locale): string {
  return onSite(localizedPath(onSite(path), locale))
}

/** Open Graph's name for each language (og:locale). */
export const OG_LOCALE: Record<SiteLocale, string> = { en: 'en_US', fr: 'fr_FR', es: 'es_ES' }

/** Each language in its own name, for the language menus. */
export const LANGUAGE_LABELS: Record<SiteLocale, string> = { en: 'English', fr: 'Français', es: 'Español' }
