/**
 * The proofreader's shared model, used by the website and (later) the app: what a checker returns,
 * how issues are grouped, and how a fix is applied. The checker itself (Harper, a grammar and
 * spelling checker compiled to WebAssembly) runs on the device; nothing here knows how.
 */

/** English variants the checker knows (spelling such as color/colour, and some usage). */
export const DIALECTS = [
  { id: 'american', label: 'English (US)' },
  { id: 'british', label: 'English (UK)' },
  { id: 'australian', label: 'English (Australia)' },
  { id: 'canadian', label: 'English (Canada)' },
  { id: 'indian', label: 'English (India)' },
] as const

export type DialectId = (typeof DIALECTS)[number]['id']

export const isDialect = (value: unknown): value is DialectId => DIALECTS.some((d) => d.id === value)

export type SuggestionKind = 'replace' | 'remove' | 'insert-after'

export type ProofSuggestion = { kind: SuggestionKind; text: string }

/** Issue groups shown to people (each has its own colour and label). */
export const ISSUE_GROUPS = [
  { id: 'spelling', label: 'Spelling' },
  { id: 'grammar', label: 'Grammar' },
  { id: 'punctuation', label: 'Punctuation' },
  { id: 'style', label: 'Style' },
] as const

export type IssueGroup = (typeof ISSUE_GROUPS)[number]['id']

/** One issue in the text. `start`/`end` are JavaScript string offsets (UTF-16), end exclusive. */
export type ProofIssue = {
  start: number
  end: number
  /** The checker's own rule family (e.g. "Agreement"), kept for grouping and tracking. */
  kind: string
  group: IssueGroup
  /** One sentence; words in `backticks` are quoted from the text (see messageParts). */
  message: string
  /** The text the issue points at. */
  problem: string
  suggestions: ProofSuggestion[]
}

/**
 * A proofreader: the website runs one in a Web Worker, the app will run the same one in a hidden
 * WebView. Only `lint(text) → issues` crosses that boundary.
 */
export interface Linter {
  lint(text: string): Promise<ProofIssue[]>
  setDialect(dialect: DialectId): Promise<void>
  dispose(): void
}

const GROUP_BY_KIND: Record<string, IssueGroup> = {
  Spelling: 'spelling',
  Typo: 'spelling',
  Punctuation: 'punctuation',
  Capitalization: 'punctuation',
  Formatting: 'punctuation',
  BoundaryError: 'punctuation',
  Style: 'style',
  Readability: 'style',
  Redundancy: 'style',
  Repetition: 'style',
  WordChoice: 'style',
  Enhancement: 'style',
  Regionalism: 'style',
}

/** The group for a checker rule family; anything unknown (Agreement, Usage, Eggcorn…) is grammar. */
export const groupOf = (kind: string): IssueGroup => GROUP_BY_KIND[kind] ?? 'grammar'

/**
 * A one-letter capital ("A") reads as all caps to the checker, so it suggests "AN" for "A email".
 * Words that start a sentence get a capital first letter only.
 */
export function matchCase(problem: string, replacement: string): string {
  const single = /^\p{Lu}$/u.test(problem)
  if (single && replacement.length > 1 && replacement === replacement.toUpperCase() && replacement !== replacement.toLowerCase()) {
    return replacement[0] + replacement.slice(1).toLowerCase()
  }
  return replacement
}

/** Straight and curly apostrophes read the same, so "There's" and "There’s" are one fix. */
const sameLooking = (text: string) => text.replace(/[\u2018\u2019\u02BC]/g, "'").replace(/[\u201C\u201D]/g, '"')

/** Drops fixes that would look the same on screen (the checker sometimes offers "There's" twice), keeping the first. */
export function uniqueSuggestions(suggestions: ProofSuggestion[]): ProofSuggestion[] {
  const seen = new Set<string>()
  return suggestions.filter((s) => {
    const key = `${s.kind}\u0000${sameLooking(s.text)}`
    if (seen.has(key)) return false
    seen.add(key)
    return true
  })
}

/** The text after applying one suggestion to one issue. */
export function applySuggestion(text: string, issue: Pick<ProofIssue, 'start' | 'end'>, suggestion: ProofSuggestion): string {
  const before = text.slice(0, issue.start)
  const after = text.slice(issue.end)
  const problem = text.slice(issue.start, issue.end)
  switch (suggestion.kind) {
    case 'replace':
      return before + suggestion.text + after
    case 'remove':
      return before + after
    case 'insert-after':
      return before + problem + suggestion.text + after
  }
}

/** How many characters a suggestion adds (negative when it removes some). */
export function suggestionDelta(issue: Pick<ProofIssue, 'start' | 'end'>, suggestion: ProofSuggestion): number {
  const length = issue.end - issue.start
  if (suggestion.kind === 'replace') return suggestion.text.length - length
  if (suggestion.kind === 'remove') return -length
  return suggestion.text.length
}

/**
 * The other issues after one was fixed, moved to the fixed text, so the list and the underlines stay
 * right until the next check. Issues overlapping the fixed one are dropped.
 */
export function shiftIssues<T extends ProofIssue>(issues: T[], fixed: T, suggestion: ProofSuggestion): T[] {
  const delta = suggestionDelta(fixed, suggestion)
  return issues.flatMap((i) => {
    if (i === fixed) return []
    if (i.end <= fixed.start) return [i]
    if (i.start >= fixed.end) return [{ ...i, start: i.start + delta, end: i.end + delta }]
    return []
  })
}

/**
 * Applies the first suggestion of every issue that has one, from the end of the text back, skipping
 * issues that overlap one already fixed. Returns the new text and how many fixes were made.
 */
export function applyAll(text: string, issues: ProofIssue[]): { text: string; fixed: number } {
  const fixable = issues.filter((i) => i.suggestions.length > 0).sort((a, b) => b.start - a.start || b.end - a.end)
  let out = text
  let fixed = 0
  let limit = Infinity
  for (const issue of fixable) {
    if (issue.end > limit || (issue.end === limit && issue.start === limit)) continue
    out = applySuggestion(out, issue, issue.suggestions[0])
    limit = issue.start
    fixed++
  }
  return { text: out, fixed }
}

/** A short label for a suggestion button: what the text will become. */
export function suggestionLabel(issue: Pick<ProofIssue, 'problem'>, suggestion: ProofSuggestion): string {
  if (suggestion.kind === 'remove') return issue.problem.trim() ? `Remove “${issue.problem.trim()}”` : 'Remove the space'
  if (suggestion.kind === 'insert-after') return `Add “${suggestion.text}”`
  if (!suggestion.text.trim()) return suggestion.text.length === 1 ? 'One space' : 'Remove'
  return suggestion.text
}

/** Splits a message into plain text and `quoted` parts, so quotes can be shown in bold. */
export function messageParts(message: string): { text: string; quoted: boolean }[] {
  return message
    .split('`')
    .map((text, i) => ({ text, quoted: i % 2 === 1 }))
    .filter((p) => p.text !== '')
}

/** Ignoring an issue hides it and every later one with the same words and message. */
export const ignoreKey = (issue: Pick<ProofIssue, 'problem' | 'message'>) => `${issue.problem}\u0000${issue.message}`

/** Counts per group, in display order, for the summary line. */
export function countByGroup(issues: Pick<ProofIssue, 'group'>[]): { id: IssueGroup; label: string; count: number }[] {
  return ISSUE_GROUPS.map((g) => ({ ...g, count: issues.filter((i) => i.group === g.id).length })).filter((g) => g.count > 0)
}

/** The longest text the page checks: about 15,000 words, still checked in well under a second. */
export const MAX_PROOFREAD_CHARS = 100_000

/** A short text with a few mistakes, for "Try an example". */
export const PROOFREAD_EXAMPLE =
  'Their are many reasons to proofread you’re writing before you send it. A email with a typo can make a bad impression , and its easy to miss mistakes when you read your own text to quickly. I recieved a message last week that was was hard to understand.'
