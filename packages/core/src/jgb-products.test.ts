import { describe, expect, it } from 'bun:test'
import { byCategory, iconPath, JGB_PRODUCTS, otherJgbProducts, parseProductsFeed } from './jgb-products'

const product = { id: 'a', name: 'A', tagline: 'Does A', url: 'https://a.example/', kind: 'web-app' as const }

describe('parseProductsFeed', () => {
  it('accepts a version 1 feed; category and icon fall back when missing', () => {
    expect(parseProductsFeed({ version: 1, products: [product] })).toEqual([{ ...product, category: 'Apps', icon: null }])
    const full = { ...product, category: 'Tools', icon: 'https://jgb.solutions/assets/images/products/a.svg' }
    expect(parseProductsFeed({ version: 1, products: [full] })).toEqual([full])
    expect(parseProductsFeed({ version: 1, products: [{ ...full, icon: 'http://x/a.svg' }] })[0].icon).toBeNull()
  })

  it('finds the saved icon and groups products by category in feed order', () => {
    expect(iconPath({ id: 'a', icon: 'https://jgb.solutions/x/a.png' })).toBe('/jgb-products/a.png')
    expect(iconPath({ id: 'a', icon: null })).toBeNull()
    const [a, b, c] = parseProductsFeed({
      version: 1,
      products: [
        { ...product, id: 'a', category: 'Games' },
        { ...product, id: 'b', category: 'Tools' },
        { ...product, id: 'c', category: 'Games' },
      ],
    })
    expect(byCategory([a, b, c])).toEqual([
      { category: 'Games', products: [a, c] },
      { category: 'Tools', products: [b] },
    ])
  })

  it('rejects other versions, missing fields, unknown kinds and non-https URLs', () => {
    expect(() => parseProductsFeed({ version: 2, products: [] })).toThrow()
    expect(() => parseProductsFeed({ version: 1, products: [{ ...product, name: '' }] })).toThrow()
    expect(() => parseProductsFeed({ version: 1, products: [{ ...product, kind: 'tv' }] })).toThrow()
    expect(() => parseProductsFeed({ version: 1, products: [{ ...product, url: 'http://a.example/' }] })).toThrow()
    expect(() => parseProductsFeed(null)).toThrow()
  })
})

describe('JGB_PRODUCTS', () => {
  it('includes JGB Tools, which is left out of its own "more" list', () => {
    expect(JGB_PRODUCTS.some((p) => p.id === 'jgb-tools')).toBe(true)
    expect(otherJgbProducts('jgb-tools').some((p) => p.id === 'jgb-tools')).toBe(false)
    expect(otherJgbProducts('jgb-tools').length).toBeGreaterThan(0)
  })
})
