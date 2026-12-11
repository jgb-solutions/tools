import { createTranslator, type Translator } from '@jgb-solutions/kit/i18n'
import { type SiteLocale, siteLocaleFromPath } from '@jgb/core/site-locales'
import { loadMessages, type Messages, type Translation } from '@jgb/core/i18n'
import { getRouteApi } from '@tanstack/react-router'

/**
 * The page's language and its `t`. The language comes from the address
 * (English unprefixed, /fr/…, /es/…), never from the browser or a cookie, so every address is
 * one language and is prerendered, cached and indexed as such. The browser's language only moves a
 * first visit, in the browser (lib/locale-cookie.ts).
 */
export type I18n = { locale: SiteLocale; t: Translator<Messages> }

/** What the root route keeps in its context: plain data only (a function can't travel from server to browser). */
export type I18nContext = { locale: SiteLocale; messages: Translation }

/** The page's public path, with its language prefix (the router's own location has it taken off: router.tsx). */
export function pagePath(location: { pathname: string; publicHref?: string }): string {
  return location.publicHref ? new URL(location.publicHref, 'http://tools.invalid').pathname : location.pathname
}

const loaded = new Map<SiteLocale, Promise<I18nContext>>()

/** For the root route's beforeLoad: each language's catalog, loaded once and reused. */
export function i18nFor(path: string): Promise<I18nContext> {
  const locale = siteLocaleFromPath(path)
  let i18n = loaded.get(locale)
  if (!i18n) {
    i18n = loadMessages(locale).then((messages) => ({ locale, messages }))
    loaded.set(locale, i18n)
  }
  return i18n
}

const translators = new WeakMap<Translation, I18n>()

/** The language and `t` of a context, made once per catalog: in a route's head, `i18nOf(match.context.i18n)`. */
export function i18nOf({ locale, messages }: I18nContext): I18n {
  let i18n = translators.get(messages)
  if (!i18n) {
    i18n = { locale, t: createTranslator<Messages>(locale, messages) }
    translators.set(messages, i18n)
  }
  return i18n
}

const root = getRouteApi('__root__')

/** The page's language and `t`, in a component. */
export function useI18n(): I18n {
  return i18nOf(root.useRouteContext({ select: (context) => context.i18n }))
}

/** `const t = useT()`, then `t('site.home.title')`: keys and their params are typed. */
export function useT(): Translator<Messages> {
  return useI18n().t
}
