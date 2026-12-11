import { describe, expect, it } from 'bun:test'
import { localeOf, resolveLocale, translatorFor } from './i18n-core'

describe('localeOf', () => {
  it('picks the first phone language the app has', () => {
    expect(localeOf(['fr-CA', 'en-US'])).toBe('fr')
    expect(localeOf(['de-DE', 'es-MX', 'en-US'])).toBe('es')
    expect(localeOf(['ht-HT'])).toBe('fr')
  })
  it('falls back to English', () => {
    expect(localeOf(['de-DE', 'ja-JP'])).toBe('en')
    expect(localeOf([])).toBe('en')
  })
})

describe('resolveLocale', () => {
  it('prefers the language chosen in the app', () => {
    expect(resolveLocale('ht', ['es-ES'])).toBe('es')
    expect(resolveLocale('en', ['es-ES'])).toBe('en')
  })
  it('follows the phone when nothing (or something unknown) was chosen', () => {
    expect(resolveLocale(null, ['es-ES'])).toBe('es')
    expect(resolveLocale('de', ['fr-FR'])).toBe('fr')
    expect(resolveLocale(undefined, ['pt-BR'])).toBe('en')
  })
})

describe('translatorFor', () => {
  it('translates and fills placeholders', () => {
    expect(translatorFor('en')('tabs.tools')).toBe('Tools')
    expect(translatorFor('fr')('tabs.tools')).toBe('Outils')
    expect(translatorFor('es')('about.version', { version: '1.1.0' })).toContain('1.1.0')
  })
  it('makes each translator once', () => {
    expect(translatorFor('fr')).toBe(translatorFor('fr'))
  })
})
