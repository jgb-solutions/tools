import { describe, expect, test } from 'bun:test'
import { isSiteLocale, negotiateSite, SITE_LOCALES, siteAlternates, siteLocaleFromPath, stripSiteLocale } from './site-locales'

describe('site locales (Haitian Creole dropped, 2026-12-07)', () => {
  test('three languages', () => {
    expect([...SITE_LOCALES]).toEqual(['en', 'fr', 'es'])
    expect(isSiteLocale('fr')).toBe(true)
    expect(isSiteLocale('ht')).toBe(false)
  })

  test('/ht/… is an English address that no route matches', () => {
    expect(siteLocaleFromPath('/fr/qr')).toBe('fr')
    expect(siteLocaleFromPath('/ht/qr')).toBe('en')
    expect(stripSiteLocale('/es/qr')).toBe('/qr')
    expect(stripSiteLocale('/ht/qr')).toBe('/ht/qr')
    expect(stripSiteLocale('/ht')).toBe('/ht')
  })

  test('hreflang has en, fr, es and x-default only', () => {
    expect(siteAlternates('/guides', 'https://tools.jgb.solutions').map((a) => a.hreflang)).toEqual(['en', 'fr', 'es', 'x-default'])
  })

  test('a Creole phone or browser gets French, then English', () => {
    expect(negotiateSite('ht-HT')).toBe('fr')
    expect(negotiateSite('ht')).toBe('fr')
    expect(negotiateSite('ht;q=0.9,es;q=0.8')).toBe('fr')
    expect(negotiateSite('es-MX,ht')).toBe('es')
    expect(negotiateSite('en-US,ht')).toBe('en')
    expect(negotiateSite('de-DE')).toBe('en')
    expect(negotiateSite('')).toBe('en')
    expect(negotiateSite(null)).toBe('en')
  })
})
