import { describe, expect, it } from 'bun:test'
import { analyzeText, formatDuration, hasSegmenter, KEYWORD_LIMIT, READING_WPM, SPEAKING_WPM } from './word-count'

// Every behavior must hold on both paths: Intl.Segmenter and the plain fallback the app may use.
const PATHS = [
  ['Intl.Segmenter', { segmenter: true }],
  ['fallback', { segmenter: false }],
] as const

describe.each(PATHS)('analyzeText (%s)', (_, options) => {
  it('counts nothing for an empty or blank text', () => {
    for (const text of ['', '   ', '\n\n\n', ' \t \n ']) {
      const r = analyzeText(text, options)
      expect([r.words, r.sentences, r.paragraphs, r.readingSeconds, r.speakingSeconds]).toEqual([0, 0, 0, 0, 0])
      expect(r.keywords).toEqual([])
    }
    expect(analyzeText('', options).characters).toBe(0)
  })

  it('counts plain English', () => {
    const r = analyzeText('The quick brown fox jumps over the lazy dog.', options)
    expect(r.words).toBe(9)
    expect(r.characters).toBe(44)
    expect(r.charactersNoSpaces).toBe(36)
    expect(r.sentences).toBe(1)
    expect(r.paragraphs).toBe(1)
  })

  it('ignores punctuation on its own and keeps contractions and numbers whole', () => {
    expect(analyzeText('Hello, world! -- ... ?!', options).words).toBe(2)
    expect(analyzeText("Don't stop, it's 3.14 or 1,000 — fine.", options).words).toBe(7)
    expect(analyzeText('(one) [two] "three"', options).words).toBe(3)
  })

  it('counts sentences ended by . ! and ?, and ignores decimals', () => {
    expect(analyzeText('Hi there. How are you? Great! And more', options).sentences).toBe(4)
    expect(analyzeText('Pi is 3.14 today.', options).sentences).toBe(1)
    expect(analyzeText('He said "stop." Then left.', options).sentences).toBe(2)
    expect(analyzeText('No end mark', options).sentences).toBe(1)
    expect(analyzeText('...', options).sentences).toBe(0)
  })

  it('counts paragraphs split by blank lines, however many', () => {
    expect(analyzeText('One\nstill one', options).paragraphs).toBe(1)
    expect(analyzeText('One\n\nTwo', options).paragraphs).toBe(2)
    expect(analyzeText('One\n\n\n\n  \nTwo\r\n\r\nThree\n\n', options).paragraphs).toBe(3)
    expect(analyzeText('\n\nStarts late', options).paragraphs).toBe(1)
  })

  it('counts line breaks as characters but not as characters without spaces', () => {
    const r = analyzeText('a b\nc\t', options)
    expect(r.characters).toBe(6)
    expect(r.charactersNoSpaces).toBe(3)
  })

  it('counts an emoji as one character and not as a word', () => {
    const r = analyzeText('Hi 😀 there 👍', options)
    expect(r.words).toBe(2)
    expect(r.characters).toBe(12)
    expect(r.charactersNoSpaces).toBe(9)
  })

  it('counts Chinese and Japanese, which have no spaces', () => {
    const zh = analyzeText('我喜欢学习。你呢？', options)
    expect(zh.sentences).toBe(2)
    expect(zh.words).toBeGreaterThanOrEqual(4)
    expect(zh.characters).toBe(9)
    const ja = analyzeText('今日は天気がいいです。散歩に行きます。', options)
    expect(ja.sentences).toBe(2)
    expect(ja.words).toBeGreaterThan(2)
  })

  it('counts accented and non-Latin words', () => {
    expect(analyzeText('Élève café naïve', options).words).toBe(3)
    expect(analyzeText('Привет мир', options).words).toBe(2)
    expect(analyzeText('안녕하세요 세계', options).words).toBe(2)
  })

  it('works out reading and speaking time from the word count', () => {
    const text = Array(READING_WPM).fill('word').join(' ')
    const r = analyzeText(text, options)
    expect(r.words).toBe(READING_WPM)
    expect(r.readingSeconds).toBe(60)
    expect(r.speakingSeconds).toBe(Math.round((READING_WPM / SPEAKING_WPM) * 60))
  })

  it('lists the top keywords, skipping stop words and short words', () => {
    const text = 'The cat and the dog. A cat is a cat; dogs like it. Cat, dog, to be or not.'
    const r = analyzeText(text, options)
    expect(r.keywords[0]).toEqual({ word: 'cat', count: 4, percent: expect.any(Number) })
    const words = r.keywords.map((k) => k.word)
    expect(words).toContain('dog')
    expect(words).toContain('dogs')
    for (const skipped of ['the', 'and', 'is', 'it', 'to', 'be', 'or', 'not', 'like']) expect(words).not.toContain(skipped)
  })

  it('works out each keyword’s share of all words, ties in first-seen order', () => {
    const r = analyzeText('apple banana apple cherry banana grape', options)
    expect(r.keywords).toEqual([
      { word: 'apple', count: 2, percent: 33.3 },
      { word: 'banana', count: 2, percent: 33.3 },
      { word: 'cherry', count: 1, percent: 16.7 },
      { word: 'grape', count: 1, percent: 16.7 },
    ])
  })

  it('merges upper and lower case and curly apostrophes, and caps the list at ten', () => {
    expect(analyzeText('Rust RUST rust', options).keywords).toEqual([{ word: 'rust', count: 3, percent: 100 }])
    expect(analyzeText("don’t don't", options).keywords).toEqual([])
    const many = Array.from({ length: 15 }, (_, i) => `word${String.fromCharCode(97 + i)}`).join(' ')
    expect(analyzeText(many, options).keywords).toHaveLength(KEYWORD_LIMIT)
  })
})

describe('Intl.Segmenter path', () => {
  it('splits Chinese into real words', () => {
    if (!hasSegmenter()) return
    // Characters alone would give 6; the dictionary groups them.
    expect(analyzeText('我喜欢学习中文', { segmenter: true }).words).toBeLessThan(7)
  })
})

describe('the fallback', () => {
  const originalSegmenter = Intl.Segmenter

  it('is picked automatically when the engine has no Intl.Segmenter', () => {
    try {
      // Hermes, the app's engine, may be missing it.
      Reflect.deleteProperty(Intl, 'Segmenter')
      expect(hasSegmenter()).toBe(false)
      const r = analyzeText('Hello there. Second one!')
      expect(r.words).toBe(4)
      expect(r.sentences).toBe(2)
    } finally {
      Object.defineProperty(Intl, 'Segmenter', { value: originalSegmenter, configurable: true, writable: true })
    }
    expect(hasSegmenter()).toBe(originalSegmenter !== undefined)
  })

  it('counts each CJK character as a word, as there are no spaces to split on', () => {
    expect(analyzeText('我喜欢学习', { segmenter: false }).words).toBe(5)
    expect(analyzeText('hello世界', { segmenter: false }).words).toBe(3)
  })
})

describe('formatDuration', () => {
  it('writes seconds and minutes', () => {
    expect(formatDuration(0)).toBe('0 sec')
    expect(formatDuration(45)).toBe('45 sec')
    expect(formatDuration(60)).toBe('1 min')
    expect(formatDuration(150)).toBe('2 min 30 sec')
  })
})
