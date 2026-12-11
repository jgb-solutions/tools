import { describe, expect, it } from 'bun:test'
import { checkCatalog } from '@jgb-solutions/kit/i18n'
import { loadMessages } from '../i18n'
import { en } from './en'
import { es } from './es'
import { fr } from './fr'

describe('messages', () => {
  const translations = { fr, es }
  for (const [code, catalog] of Object.entries(translations)) {
    it(`${code} has exactly English's keys, placeholders and no empty strings`, () => {
      expect(checkCatalog(en, catalog)).toEqual([])
    })
  }

  it('loadMessages returns each language’s catalog', async () => {
    expect(await loadMessages('en')).toBe(en)
    expect(await loadMessages('fr')).toBe(fr)
    expect(await loadMessages('es')).toBe(es)
  })
})

describe('tool names', () => {
  it('English tool names, descriptions and categories match the registry', async () => {
    const { CATEGORIES, TOOL_INFO } = await import('../tools')
    // Widened to plain strings: the catalog's types are the exact English literals.
    const tools: Record<string, { name: string; description: string }> = en.tools
    for (const tool of TOOL_INFO) {
      expect(tools[tool.id]).toEqual({ name: tool.name, description: tool.description })
    }
    expect(Object.keys(en.tools).sort()).toEqual(TOOL_INFO.map((t) => t.id).sort())
    for (const c of CATEGORIES) expect(en.categories[c.id]).toBe(c.label)
    expect(Object.keys(en.categories).sort()).toEqual(CATEGORIES.map((c) => c.id).sort())
  })
})

describe('QR reader labels', () => {
  it('English kinds and link warnings match qr-read', async () => {
    const { QR_KIND_LABEL, URL_WARNING_TEXT } = await import('../qr-read')
    const kinds: Record<string, string> = en.qrScan.kinds
    const warnings: Record<string, string> = en.qrScan.warnings
    expect(kinds).toEqual(QR_KIND_LABEL)
    expect(warnings).toEqual(URL_WARNING_TEXT)
  })
})
