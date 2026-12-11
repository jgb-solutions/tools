import { DEFAULT_LOCALE, localizedPath } from '@jgb-solutions/kit/i18n'
import { type SiteLocale, siteLocaleFromPath, stripSiteLocale } from '@jgb/core/site-locales'
import { onSite } from '@jgb/core/locale-path'
import { createRouter } from '@tanstack/react-router'
import { createIsomorphicFn, getGlobalStartContext } from '@tanstack/react-start'
import { routeTree } from './routeTree.gen'

/**
 * This request's CSP nonce (set by the request middleware in src/start.ts). None in the browser,
 * and none if the router is created before the middleware has run (it then renders no page).
 */
const cspNonce = createIsomorphicFn()
  .server(() => {
    try {
      return getGlobalStartContext()?.nonce
    } catch {
      return undefined
    }
  })
  .client(() => undefined)

export function getRouter() {
  // The page's language: /fr/… and /es/… are the same routes as
  // English's unprefixed addresses. The prefix is taken off before routes are matched, and every
  // link, redirect and navigation the router writes gets the current page's prefix back, so routes
  // and links never spell it out. One router per request on the server, so `locale` is that request's.
  // /ht/… was removed : it reads as English, so no route matches it (404).
  let locale: SiteLocale = 'en'
  return createRouter({
    routeTree,
    ssr: { nonce: cspNonce() },
    rewrite: {
      input: ({ url }) => {
        locale = siteLocaleFromPath(url.pathname)
        if (locale !== DEFAULT_LOCALE) url.pathname = onSite(stripSiteLocale(url.pathname))
        return url
      },
      output: ({ url }) => {
        if (locale !== DEFAULT_LOCALE) url.pathname = onSite(localizedPath(url.pathname, locale))
        return url
      },
    },
  })
}
