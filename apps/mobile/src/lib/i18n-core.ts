import { createTranslator, type Translator } from '@jgb-solutions/kit/i18n'
import type { Messages, Translation } from '@jgb/core/i18n'
import { en } from '@jgb/core/messages/en'
import { es } from '@jgb/core/messages/es'
import { fr } from '@jgb/core/messages/fr'
import { isSiteLocale, negotiateSite, type SiteLocale } from '@jgb/core/site-locales'

/**
 * The app's language and its `t`, as in the public starter: the catalogs in packages/core/src/messages,
 * all three shipped in the app (a few kilobytes). Plain functions, testable with `bun test`; the
 * provider and hooks are in ./i18n.tsx.
 *
 * The rule: the app follows the phone's language when it has it, else English; a
 * language chosen in the app (first launch, or Settings → Language) wins and is kept on this device.
 * Kreyòl was removed: a Kreyòl phone gets French, and a saved 'ht' choice no longer
 * counts, so the language screen shows again.
 */
const CATALOGS: Record<SiteLocale, Translation> = { en, fr, es }

/** Where the chosen language is kept (AsyncStorage). */
export const LANGUAGE_KEY = 'language'

/** The app's language for the phone's preferred languages (BCP 47 tags, most wanted first): the first one the app has, else English. */
export function localeOf(languageTags: readonly string[]): SiteLocale {
  return negotiateSite(languageTags.join(','))
}

/** The language to use: the one chosen in the app if it's still one we have, else the phone's. */
export function resolveLocale(chosen: unknown, languageTags: readonly string[]): SiteLocale {
  return isSiteLocale(chosen) ? chosen : localeOf(languageTags)
}

const translators = new Map<SiteLocale, Translator<Messages>>()

/** `t` for a language, made once. English fills any gap a translation leaves. */
export function translatorFor(locale: SiteLocale): Translator<Messages> {
  let t = translators.get(locale)
  if (!t) {
    t = createTranslator<Messages>(locale, CATALOGS[locale], en)
    translators.set(locale, t)
  }
  return t
}
