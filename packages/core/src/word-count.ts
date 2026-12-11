/**
 * Word Counter logic: words, characters, sentences, paragraphs, reading and speaking time, and the
 * most-used words. Pure functions that run on the device; nothing is sent anywhere.
 *
 * Words and sentences use Intl.Segmenter, which knows how languages like Chinese and Japanese mark
 * word and sentence boundaries. The app's Hermes engine may not have it, so every function also has
 * a simple whitespace/punctuation fallback, picked automatically when Intl.Segmenter is missing.
 */

/** Average adult silent-reading and speaking speeds, in words per minute. */
export const READING_WPM = 238
export const SPEAKING_WPM = 183

/** How many top keywords to list. */
export const KEYWORD_LIMIT = 10

/** Shorter words (such as "an" or "to") are never keywords; CJK words are exempt, see isKeyword. */
export const KEYWORD_MIN_LENGTH = 3

export type TextStats = {
  words: number
  /** Every character, spaces and line breaks included (an emoji counts once). */
  characters: number
  charactersNoSpaces: number
  sentences: number
  paragraphs: number
  readingSeconds: number
  speakingSeconds: number
}

export type Keyword = { word: string; count: number; /** Share of all words, in percent, one decimal. */ percent: number }

export type TextAnalysis = TextStats & { keywords: Keyword[] }

export type AnalyzeOptions = {
  /** Force the Intl.Segmenter path on or off. Left out, it is used whenever the engine has it. */
  segmenter?: boolean
}

/** True when this engine has Intl.Segmenter (Hermes, the app's engine, may not). */
export const hasSegmenter = (): boolean => typeof Intl !== 'undefined' && 'Segmenter' in Intl && typeof Intl.Segmenter === 'function'

// Letters and digits in most scripts, written as ranges because Unicode property escapes (\p{L}) are
// not available in every engine. Punctuation, symbols and emoji sit outside these ranges.
const CJK = '\\u3040-\\u30FF\\u3400-\\u4DBF\\u4E00-\\u9FFF'
const LETTERS =
  '0-9A-Za-z\\u00AA\\u00B5\\u00BA\\u00C0-\\u00D6\\u00D8-\\u00F6\\u00F8-\\u1FFF\\u2C00-\\u2FFF\\uAC00-\\uD7AF\\uFF10-\\uFF19\\uFF21-\\uFF3A\\uFF41-\\uFF5A'
const HAS_LETTER = new RegExp(`[${LETTERS}${CJK}]`)
const HAS_CJK = new RegExp(`[${CJK}]`)
const CJK_OR_WORD = new RegExp(`[${CJK}]|[${LETTERS}]+(?:(?:['’.][${LETTERS}]+)|(?:,[0-9]+))*`, 'g')

/** Sentence-ending marks: Latin ones need a space after them, CJK ones end a sentence on their own. */
const LATIN_END = new Set(['.', '!', '?', '…'])
const CJK_END = new Set(['。', '！', '？'])
/** Quotes and brackets that can close a sentence right after its end mark, as in: He said "stop." */
const CLOSERS = new Set(['"', "'", '”', '’', ')', ']', '»'])

/** Every word, as written. */
function wordsOf(text: string, segmenter: boolean): string[] {
  if (segmenter) {
    const words: string[] = []
    for (const part of new Intl.Segmenter(undefined, { granularity: 'word' }).segment(text)) {
      if (part.isWordLike) words.push(part.segment)
    }
    return words
  }
  // Each CJK character stands alone (those scripts have no spaces); other words run to the next space
  // or punctuation, keeping inner apostrophes, dots and thousands commas (don't, 3.14, 1,000).
  return text.match(CJK_OR_WORD) ?? []
}

/** Sentences that hold at least one letter or digit (a stray "..." or emoji is not a sentence). */
function sentencesOf(text: string, segmenter: boolean): string[] {
  if (segmenter) {
    const sentences: string[] = []
    for (const part of new Intl.Segmenter(undefined, { granularity: 'sentence' }).segment(text)) {
      if (HAS_LETTER.test(part.segment)) sentences.push(part.segment)
    }
    return sentences
  }

  const chars = Array.from(text)
  const sentences: string[] = []
  let current = ''
  for (let i = 0; i < chars.length; i++) {
    const ch = chars[i]
    current += ch
    if (!LATIN_END.has(ch) && !CJK_END.has(ch)) continue
    // Take the rest of the run: "?!", "...", and closing quotes or brackets.
    let cjk = CJK_END.has(ch)
    while (i + 1 < chars.length && (LATIN_END.has(chars[i + 1]) || CJK_END.has(chars[i + 1]) || CLOSERS.has(chars[i + 1]))) {
      i++
      current += chars[i]
      if (CJK_END.has(chars[i])) cjk = true
    }
    // "3.14" and "e.g." continue; a mark followed by a space (or the end) closes the sentence.
    const next = chars[i + 1]
    if (cjk || next === undefined || /\s/.test(next)) {
      sentences.push(current)
      current = ''
    }
  }
  sentences.push(current)
  return sentences.filter((s) => HAS_LETTER.test(s))
}

/** Blocks of text separated by one or more blank lines. */
function paragraphsOf(text: string): number {
  return text.split(/\r?\n[^\S\r\n]*(?:\r?\n[^\S\r\n]*)+/).filter((p) => p.trim() !== '').length
}

/** Characters as code points, so an emoji counts once instead of twice. */
function characterCounts(text: string): { all: number; noSpaces: number } {
  let all = 0
  let spaces = 0
  for (const ch of text) {
    all++
    if (/\s/.test(ch)) spaces++
  }
  return { all, noSpaces: all - spaces }
}

const secondsAt = (words: number, wordsPerMinute: number) => Math.round((words / wordsPerMinute) * 60)

/** English filler words that would otherwise top every keyword list. Apostrophes are plain ('). */
const STOP_WORDS = new Set(
  (
    "about above after again against all also and any are because been before being below between both but can can't cannot could couldn't " +
    "did didn't does doesn't doing don't down during each even few for from further get got had hadn't has hasn't have haven't having her here " +
    "hers herself him himself his how i'd i'll i'm i've into isn't its it's itself just let like many may more most much mustn't myself new " +
    "nor not now off old once only other our ours ourselves out over own said same say see shan't she she's should shouldn't some such than " +
    "that that's the their theirs them themselves then there there's these they they'd they'll they're they've this those through too two under " +
    "until use very was wasn't way were weren't what what's when where which while who whom whose why will with won't would wouldn't you " +
    "you'd you'll you're you've your yours yourself yourselves"
  ).split(' '),
)

/** Keeps a word as a keyword unless it is a stop word or too short (CJK words are short by nature). */
function isKeyword(word: string): boolean {
  if (STOP_WORDS.has(word)) return false
  return HAS_CJK.test(word) || Array.from(word).length >= KEYWORD_MIN_LENGTH
}

/** The most used words, by count (ties keep the order they first appear in). */
function topKeywords(words: string[]): Keyword[] {
  const counts = new Map<string, number>()
  for (const raw of words) {
    const word = raw.toLowerCase().replace(/’/g, "'")
    if (isKeyword(word)) counts.set(word, (counts.get(word) ?? 0) + 1)
  }
  // Map keeps insertion order and Array.sort is stable, so ties stay in first-seen order.
  return [...counts]
    .sort((a, b) => b[1] - a[1])
    .slice(0, KEYWORD_LIMIT)
    .map(([word, count]) => ({ word, count, percent: Math.round((count / words.length) * 1000) / 10 }))
}

/** All the counts and the top keywords for a text. */
export function analyzeText(text: string, options: AnalyzeOptions = {}): TextAnalysis {
  const segmenter = options.segmenter ?? hasSegmenter()
  const words = wordsOf(text, segmenter)
  const chars = characterCounts(text)
  return {
    words: words.length,
    characters: chars.all,
    charactersNoSpaces: chars.noSpaces,
    sentences: sentencesOf(text, segmenter).length,
    paragraphs: paragraphsOf(text),
    readingSeconds: secondsAt(words.length, READING_WPM),
    speakingSeconds: secondsAt(words.length, SPEAKING_WPM),
    keywords: topKeywords(words),
  }
}

/** "0 sec", "45 sec", "2 min", "2 min 30 sec". */
export function formatDuration(seconds: number): string {
  if (seconds < 60) return `${seconds} sec`
  const min = Math.floor(seconds / 60)
  const sec = seconds % 60
  return sec === 0 ? `${min} min` : `${min} min ${sec} sec`
}
