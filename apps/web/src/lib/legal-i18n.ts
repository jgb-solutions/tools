import { createTranslator, type Translator } from '@jgb-solutions/kit/i18n'
import { type LegalMessages, type LegalTranslation, loadLegal } from '@jgb/core/legal'
import type { SiteLocale } from '@jgb/core/site-locales'

/**
 * The legal pages' own catalog (@jgb/core/legal), loaded in their route's beforeLoad so the head and
 * the page share it: `beforeLoad: legalContext`, then `legalOf(locale, context.legal)`.
 */
export type LegalT = Translator<LegalMessages>

const loaded = new Map<SiteLocale, Promise<LegalTranslation>>()

export async function legalContext({ context }: { context: { i18n: { locale: SiteLocale } } }) {
  const { locale } = context.i18n
  let legal = loaded.get(locale)
  if (!legal) {
    legal = loadLegal(locale)
    loaded.set(locale, legal)
  }
  return { legal: await legal }
}

const translators = new WeakMap<LegalTranslation, LegalT>()

export function legalOf(locale: SiteLocale, messages: LegalTranslation): LegalT {
  let t = translators.get(messages)
  if (!t) {
    t = createTranslator<LegalMessages>(locale, messages)
    translators.set(messages, t)
  }
  return t
}
