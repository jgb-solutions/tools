import { describe, expect, test } from 'bun:test'
import { switchTarget } from './locale-cookie'

const visit = (over: Partial<Parameters<typeof switchTarget>[0]>) =>
  switchTarget({ locale: 'en', cookie: '', languages: ['en-US'], referrer: '', origin: 'https://tools.jgb.solutions', ...over })

describe('switchTarget', () => {
  test('a French or Spanish browser moves once from English, and a Kreyòl one gets French', () => {
    expect(visit({ languages: ['fr-CA', 'en'] })).toBe('fr')
    expect(visit({ languages: ['es-MX'] })).toBe('es')
    expect(visit({ languages: ['ht'] })).toBe('fr')
  })

  test('English and unsupported languages stay', () => {
    expect(visit({})).toBeNull()
    expect(visit({ languages: ['de-DE', 'ja'] })).toBeNull()
    expect(visit({ locale: 'fr', languages: ['de'] })).toBeNull()
  })

  test('a remembered choice wins', () => {
    expect(visit({ cookie: 'a=1; locale=en', languages: ['fr'] })).toBeNull()
    expect(visit({ cookie: 'locale=es', languages: ['fr'] })).toBe('es')
    expect(visit({ locale: 'fr', cookie: 'locale=fr' })).toBeNull()
  })

  test('a prefixed address is always honoured', () => {
    expect(visit({ locale: 'fr', cookie: 'locale=en' })).toBeNull()
    expect(visit({ locale: 'es', cookie: 'locale=fr', languages: ['ht'] })).toBeNull()
    expect(visit({ cookie: 'locale=ht', languages: ['es'] })).toBe('es')
  })

  test('a bad cookie is ignored', () => {
    expect(visit({ cookie: 'locale=xx', languages: ['es'] })).toBe('es')
  })

  test('coming from one of our pages keeps this page’s language', () => {
    expect(visit({ languages: ['fr'], referrer: 'https://tools.jgb.solutions/qr' })).toBeNull()
    expect(visit({ languages: ['fr'], referrer: 'https://www.google.com/' })).toBe('fr')
    expect(visit({ languages: ['fr'], referrer: 'not a url' })).toBe('fr')
  })
})
