import { describe, expect, test } from 'bun:test'
import { pageSeo } from './site'

const canonical = (head: ReturnType<typeof pageSeo>) => head.links.find((l) => l.rel === 'canonical')?.href
const robots = (head: ReturnType<typeof pageSeo>) => head.meta.find((m) => 'name' in m && m.name === 'robots')

describe('page head per language', () => {
  test('an untranslated page in French or Spanish is noindex with the English page as canonical', () => {
    for (const locale of ['fr', 'es'] as const) {
      const head = pageSeo('/qr', 'QR Code Generator', 'x', locale)
      expect(robots(head)).toEqual({ name: 'robots', content: 'noindex, follow' })
      expect(canonical(head)).toBe('https://tools.jgb.solutions/qr')
      expect(head.links.filter((l) => l.rel === 'alternate')).toHaveLength(0)
    }
  })

  test('the English page and translated pages are their own canonical and indexable', () => {
    expect(canonical(pageSeo('/qr', 'QR Code Generator', 'x', 'en'))).toBe('https://tools.jgb.solutions/qr')
    expect(robots(pageSeo('/qr', 'QR Code Generator', 'x', 'en'))).toBeUndefined()
    const guides = pageSeo('/guides', 'Guides', 'x', 'fr')
    expect(canonical(guides)).toBe('https://tools.jgb.solutions/fr/guides')
    expect(robots(guides)).toBeUndefined()
  })
})
