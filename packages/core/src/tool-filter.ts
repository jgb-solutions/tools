import { CATEGORIES, categoryById, type CategoryId, type ToolInfo } from './tools'

/** Homepage filter: a category and/or free-text search over each tool's name, descriptions and category. */
export type ToolFilter = { category?: CategoryId; q?: string }

/** Lowercase, strip accents and join hyphenated words, so "QR", "résumé"/"resume" and "Wi-Fi"/"wifi" match. */
const normalize = (s: string) =>
  s
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .toLowerCase()
    .replace(/['’-]/g, '')
    .replace(/[^\p{L}\p{N}]+/gu, ' ')

const haystack = (t: ToolInfo) =>
  normalize([t.name, t.description, t.seoDescription, t.ogTagline, categoryById(t.category).label].join(' '))

/** Every word of the query must appear somewhere in the tool's text. */
export function matchesQuery(tool: ToolInfo, q: string | undefined): boolean {
  const words = normalize(q ?? '')
    .split(/\s+/)
    .filter(Boolean)
  if (words.length === 0) return true
  const text = haystack(tool)
  return words.every((w) => text.includes(w))
}

export function filterTools<T extends ToolInfo>(tools: readonly T[], { category, q }: ToolFilter): T[] {
  return tools.filter((t) => (!category || t.category === category) && matchesQuery(t, q))
}

/** Tools per category for the current search (so the chips show what a click would give). */
export function countByCategory(tools: readonly ToolInfo[], q: string | undefined): Record<CategoryId | 'all', number> {
  const matching = tools.filter((t) => matchesQuery(t, q))
  const counts = { all: matching.length } as Record<CategoryId | 'all', number>
  for (const c of CATEGORIES) counts[c.id] = matching.filter((t) => t.category === c.id).length
  return counts
}

const CATEGORY_IDS = new Set<string>(CATEGORIES.map((c) => c.id))

/** Parse ?category=&q= from the URL, dropping anything unknown or oversized. */
export function parseToolFilter(search: Record<string, unknown>): ToolFilter {
  const out: ToolFilter = {}
  if (typeof search.category === 'string' && CATEGORY_IDS.has(search.category)) out.category = search.category as CategoryId
  if (typeof search.q === 'string' && search.q.trim()) out.q = search.q.slice(0, 80)
  return out
}
