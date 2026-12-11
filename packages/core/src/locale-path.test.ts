import { describe, expect, test } from 'bun:test'
import { onSite, pathIn } from './locale-path'

describe('pathIn', () => {
  test('adds, swaps and removes the language prefix', () => {
    expect(pathIn('/qr', 'fr')).toBe('/fr/qr')
    expect(pathIn('/fr/qr', 'es')).toBe('/es/qr')
    expect(pathIn('/es/qr?x=1#a', 'en')).toBe('/qr?x=1#a')
    expect(pathIn('/fr', 'en')).toBe('/')
  })

  test('never leaves the site', () => {
    for (const path of ['/fr//evil.com', '//evil.com', '/\\evil.com', '/fr/\\evil.com', '/es///evil.com/x']) {
      for (const locale of ['en', 'fr', 'es'] as const) {
        const out = pathIn(path, locale)
        expect(out.startsWith('/')).toBe(true)
        expect(/^[\\/]{2}/.test(out)).toBe(false)
        expect(new URL(out, 'https://tools.jgb.solutions').origin).toBe('https://tools.jgb.solutions')
      }
    }
  })

  test('onSite collapses leading slashes and backslashes', () => {
    expect(onSite('//evil.com')).toBe('/evil.com')
    expect(onSite('/\\evil.com')).toBe('/evil.com')
    expect(onSite('/qr')).toBe('/qr')
  })
})
