import { DEFAULT_LOCALE, LOCALE_COOKIE } from '@jgb-solutions/kit/i18n'
import { isSiteLocale, negotiateSite, type SiteLocale } from '@jgb/core/site-locales'

/** Remembers a visitor's language for a year (privacy page: "Site language"). Browser only. */
export function rememberLocale(locale: SiteLocale) {
  document.cookie = `${LOCALE_COOKIE}=${locale}; path=/; max-age=31536000; samesite=lax; secure`
}

/** The visitor's remembered language, if any. */
function rememberedLocale(cookie: string): SiteLocale | null {
  const value = cookie
    .split(/;\s*/)
    .find((pair) => pair.startsWith(`${LOCALE_COOKIE}=`))
    ?.slice(LOCALE_COOKIE.length + 1)
  return isSiteLocale(value) ? value : null
}

type Visit = {
  /** The page's own language (from its address). */
  locale: SiteLocale
  /** document.cookie */
  cookie: string
  /** navigator.languages */
  languages: readonly string[]
  /** document.referrer */
  referrer: string
  /** location.origin */
  origin: string
}

/**
 * The language to switch this page to, or null to stay. In the browser only, after the page shows: the
 * server never redirects, so one address is one language and crawlers are never moved.
 *
 * - A prefixed address (/fr, /es) is always honoured (CHECKLISTS §2): only unprefixed English
 *   addresses ever move.
 * - A remembered choice (the globe, the footer list, or an earlier switch) wins.
 * - First visit, nothing remembered: a browser that prefers French or Spanish (Kreyòl counts as French) switches once
 *   to the same page in that language, and that is remembered. Other browsers stay where they are.
 * - Arriving from one of our own pages counts as a choice of this page's language.
 */
export function switchTarget(visit: Visit): SiteLocale | null {
  if (visit.locale !== DEFAULT_LOCALE) return null
  const chosen = rememberedLocale(visit.cookie)
  if (chosen) return chosen === visit.locale ? null : chosen
  if (visit.referrer) {
    try {
      if (new URL(visit.referrer).origin === visit.origin) return null
    } catch {
      // An unreadable referrer counts as none: the browser's language decides.
    }
  }
  const preferred = negotiateSite(visit.languages.join(','))
  return preferred !== DEFAULT_LOCALE && preferred !== visit.locale ? preferred : null
}
