import { describe, expect, it } from 'bun:test'
import { CATEGORIES, TOOL_INFO as TOOLS } from './tools'
import { countByCategory, filterTools, matchesQuery, parseToolFilter } from './tool-filter'

const ids = (list: { id: string }[]) => list.map((t) => t.id)

describe('tool categories', () => {
  it('every tool has a known category and every category has a tool', () => {
    const known = new Set<string>(CATEGORIES.map((c) => c.id))
    for (const t of TOOLS) expect(known.has(t.category)).toBe(true)
    for (const c of CATEGORIES) expect(TOOLS.some((t) => t.category === c.id)).toBe(true)
  })
})

describe('filterTools', () => {
  it('returns everything without a filter', () => {
    expect(filterTools(TOOLS, {})).toHaveLength(TOOLS.length)
  })

  it('filters by category', () => {
    expect(ids(filterTools(TOOLS, { category: 'web' }))).toEqual(['is-it-down', 'ip', 'link-preview'])
  })

  it('searches names and descriptions, ignoring case and accents', () => {
    expect(ids(filterTools(TOOLS, { q: 'WIFI' }))).toEqual(['qr'])
    expect(ids(filterTools(TOOLS, { q: 'passwörd' }))).toContain('password')
    expect(ids(filterTools(TOOLS, { q: 'whatsapp chat' }))).toContain('text')
  })

  it('combines category and search', () => {
    expect(ids(filterTools(TOOLS, { category: 'media', q: 'youtube' }))).toEqual(['youtube'])
    expect(filterTools(TOOLS, { category: 'security', q: 'youtube' })).toEqual([])
  })

  it('matches the category name too', () => {
    expect(
      matchesQuery(
        TOOLS.find((t) => t.id === 'password')!,
        'privacy',
      ),
    ).toBe(true)
  })
})

describe('countByCategory', () => {
  it('counts per category for the current search', () => {
    const all = countByCategory(TOOLS, '')
    expect(all.all).toBe(TOOLS.length)
    expect(CATEGORIES.reduce((n, c) => n + all[c.id], 0)).toBe(TOOLS.length)
    const yt = countByCategory(TOOLS, 'youtube')
    expect(yt.all).toBe(1)
    expect(yt.media).toBe(1)
    expect(yt.web).toBe(0)
  })
})

describe('parseToolFilter', () => {
  it('keeps valid values and drops the rest', () => {
    expect(parseToolFilter({ category: 'web', q: 'ip' })).toEqual({ category: 'web', q: 'ip' })
    expect(parseToolFilter({ category: 'nope', q: '   ' })).toEqual({})
    expect(parseToolFilter({ q: 'x'.repeat(200) }).q).toHaveLength(80)
  })
})
