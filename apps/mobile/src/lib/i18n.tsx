import type { Translator } from '@jgb-solutions/kit/i18n'
import type { Messages } from '@jgb/core/i18n'
import { isSiteLocale, type SiteLocale } from '@jgb/core/site-locales'
import AsyncStorage from '@react-native-async-storage/async-storage'
import { useLocales } from 'expo-localization'
import { createContext, type ReactNode, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { LANGUAGE_KEY, localeOf, resolveLocale, translatorFor } from './i18n-core'

type I18n = {
  locale: SiteLocale
  t: Translator<Messages>
  /** The phone's language as the app would use it (the first-launch screen preselects it). */
  detected: SiteLocale
  /** False until the stored choice has been read (the splash screen stays up meanwhile). */
  ready: boolean
  /** True on first launch: no language chosen yet. */
  needsChoice: boolean
  /** Uses a language from now on and keeps the choice on this device. */
  choose: (locale: SiteLocale) => void
}

const I18nContext = createContext<I18n | null>(null)

/**
 * The app's language: the phone's when the app has it, else English, until the
 * person picks one (first launch, or Settings → Language); that choice is kept in AsyncStorage and wins.
 * `useLocales` re-renders when the phone's language changes, which matters only before a choice.
 */
export function I18nProvider({ children }: { children: ReactNode }) {
  const tags = useLocales().map((entry) => entry.languageTag)
  const detected = localeOf(tags)
  const [chosen, setChosen] = useState<string | null>(null)
  const [ready, setReady] = useState(false)

  useEffect(() => {
    AsyncStorage.getItem(LANGUAGE_KEY)
      .then(setChosen)
      .catch(() => setChosen(null))
      .finally(() => setReady(true))
  }, [])

  const choose = useCallback((locale: SiteLocale) => {
    setChosen(locale)
    AsyncStorage.setItem(LANGUAGE_KEY, locale).catch(() => {})
  }, [])

  const locale = resolveLocale(chosen, tags)
  const value = useMemo<I18n>(
    () => ({ locale, t: translatorFor(locale), detected, ready, needsChoice: ready && !isSiteLocale(chosen), choose }),
    [locale, detected, ready, chosen, choose],
  )
  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>
}

export function useI18n(): I18n {
  const value = useContext(I18nContext)
  if (!value) throw new Error('useI18n needs <I18nProvider> (app/_layout.tsx)')
  return value
}

/** `const t = useT()`, then `t('about.contact')`: typed keys and params. */
export function useT(): Translator<Messages> {
  return useI18n().t
}
