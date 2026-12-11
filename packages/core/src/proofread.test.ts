import { describe, expect, test } from 'bun:test'
import {
  applyAll,
  applySuggestion,
  countByGroup,
  groupOf,
  ignoreKey,
  isDialect,
  matchCase,
  messageParts,
  type ProofIssue,
  shiftIssues,
  uniqueSuggestions,
  suggestionLabel,
} from './proofread'

const issue = (start: number, end: number, text: string, suggestions: ProofIssue['suggestions'], kind = 'Spelling'): ProofIssue => ({
  start,
  end,
  kind,
  group: groupOf(kind),
  message: 'msg',
  problem: text.slice(start, end),
  suggestions,
})

describe('groupOf', () => {
  test('maps rule families to the four groups, unknown ones to grammar', () => {
    expect(groupOf('Typo')).toBe('spelling')
    expect(groupOf('Capitalization')).toBe('punctuation')
    expect(groupOf('Redundancy')).toBe('style')
    expect(groupOf('Agreement')).toBe('grammar')
    expect(groupOf('SomethingNew')).toBe('grammar')
  })
})

describe('applySuggestion', () => {
  const text = 'I recieved it , ok'
  test('replace', () => {
    expect(applySuggestion(text, { start: 2, end: 10 }, { kind: 'replace', text: 'received' })).toBe('I received it , ok')
  })
  test('remove', () => {
    expect(applySuggestion(text, { start: 13, end: 14 }, { kind: 'remove', text: '' })).toBe('I recieved it, ok')
  })
  test('insert after', () => {
    expect(applySuggestion('Hello world', { start: 0, end: 5 }, { kind: 'insert-after', text: ',' })).toBe('Hello, world')
  })
  test('works with characters outside the basic plane (UTF-16 offsets)', () => {
    const t = '😀😀 This is an test.'
    expect(applySuggestion(t, { start: 13, end: 15 }, { kind: 'replace', text: 'a' })).toBe('😀😀 This is a test.')
  })
})

describe('shiftIssues', () => {
  test('moves later issues, keeps earlier ones and drops overlapping ones', () => {
    const text = 'teh cat teh dog'
    const a = issue(0, 3, text, [{ kind: 'replace', text: 'the' }])
    const fixed = issue(4, 7, text, [{ kind: 'replace', text: 'kitten' }])
    const overlap = issue(5, 9, text, [])
    const later = issue(8, 11, text, [{ kind: 'replace', text: 'the' }])
    const out = shiftIssues([a, fixed, overlap, later], fixed, fixed.suggestions[0])
    expect(out).toHaveLength(2)
    expect(out[0]).toBe(a)
    expect(out[1]).toMatchObject({ start: 11, end: 14 })
  })
})

describe('applyAll', () => {
  test('applies the first suggestion of each issue, skipping overlaps and issues without fixes', () => {
    const text = 'teh cat and teh  dog'
    const issues = [
      issue(0, 3, text, [{ kind: 'replace', text: 'the' }]),
      issue(12, 15, text, [{ kind: 'replace', text: 'the' }]),
      issue(14, 16, text, [{ kind: 'replace', text: 'x' }]),
      issue(15, 17, text, [{ kind: 'replace', text: ' ' }], 'Formatting'),
      issue(4, 7, text, []),
    ]
    const result = applyAll(text, issues)
    expect(result).toEqual({ text: 'the cat and the dog', fixed: 3 })
  })
  test('nothing to fix', () => {
    expect(applyAll('fine', [])).toEqual({ text: 'fine', fixed: 0 })
  })
})

describe('labels and messages', () => {
  test('suggestion labels say what happens', () => {
    expect(suggestionLabel({ problem: 'teh' }, { kind: 'replace', text: 'the' })).toBe('the')
    expect(suggestionLabel({ problem: ' ' }, { kind: 'remove', text: '' })).toBe('Remove the space')
    expect(suggestionLabel({ problem: 'was' }, { kind: 'remove', text: '' })).toBe('Remove “was”')
    expect(suggestionLabel({ problem: 'Hello' }, { kind: 'insert-after', text: ',' })).toBe('Add “,”')
    expect(suggestionLabel({ problem: '  ' }, { kind: 'replace', text: ' ' })).toBe('One space')
  })
  test('messageParts splits backtick quotes', () => {
    expect(messageParts('Did you mean to spell `recieved` this way?')).toEqual([
      { text: 'Did you mean to spell ', quoted: false },
      { text: 'recieved', quoted: true },
      { text: ' this way?', quoted: false },
    ])
  })
  test('ignoreKey and counts', () => {
    expect(ignoreKey({ problem: 'a', message: 'm' })).toBe(ignoreKey({ problem: 'a', message: 'm' }))
    expect(ignoreKey({ problem: 'a', message: 'm' })).not.toBe(ignoreKey({ problem: 'b', message: 'm' }))
    expect(countByGroup([{ group: 'style' }, { group: 'spelling' }, { group: 'spelling' }])).toEqual([
      { id: 'spelling', label: 'Spelling', count: 2 },
      { id: 'style', label: 'Style', count: 1 },
    ])
  })
  test('isDialect', () => {
    expect(isDialect('british')).toBe(true)
    expect(isDialect('klingon')).toBe(false)
  })
})

describe('matchCase', () => {
  test('a capital "A" becomes "An", not "AN"', () => {
    expect(matchCase('A', 'AN')).toBe('An')
  })
  test('leaves other words alone', () => {
    expect(matchCase('NASA', 'NASAS')).toBe('NASAS')
    expect(matchCase('a', 'an')).toBe('an')
    expect(matchCase('I', 'I’m')).toBe('I’m')
  })
})

describe('uniqueSuggestions', () => {
  test('treats straight and curly apostrophes as the same fix', () => {
    const out = uniqueSuggestions([
      { kind: 'replace', text: 'There\u2019s' },
      { kind: 'replace', text: "There's" },
      { kind: 'replace', text: 'There is' },
    ])
    expect(out).toEqual([
      { kind: 'replace', text: 'There\u2019s' },
      { kind: 'replace', text: 'There is' },
    ])
  })

  test('keeps the same text when the kind differs', () => {
    const out = uniqueSuggestions([
      { kind: 'replace', text: 'a' },
      { kind: 'insert-after', text: 'a' },
    ])
    expect(out).toHaveLength(2)
  })
})
