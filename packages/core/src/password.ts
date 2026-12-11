import { wordlist } from '@scure/bip39/wordlists/english.js'

/**
 * Password & passphrase generation with the browser's cryptographic RNG (crypto.getRandomValues).
 * Everything runs on the device; nothing is sent anywhere.
 */

/** Uniform random integer in [0, max) — rejection sampling avoids modulo bias. */
export function randomInt(max: number): number {
  if (!Number.isInteger(max) || max <= 0 || max > 2 ** 32) throw new RangeError('max must be an integer in 1..2^32')
  const limit = Math.floor(2 ** 32 / max) * max
  const buf = new Uint32Array(1)
  for (;;) {
    crypto.getRandomValues(buf)
    if (buf[0] < limit) return buf[0] % max
  }
}

const pick = <T>(items: ArrayLike<T>): T => items[randomInt(items.length)]

/** Fisher–Yates shuffle (in place) with the secure RNG. */
function shuffle<T>(items: T[]): T[] {
  for (let i = items.length - 1; i > 0; i--) {
    const j = randomInt(i + 1)
    ;[items[i], items[j]] = [items[j], items[i]]
  }
  return items
}

export const CHARSETS = {
  lower: 'abcdefghijklmnopqrstuvwxyz',
  upper: 'ABCDEFGHIJKLMNOPQRSTUVWXYZ',
  digits: '0123456789',
  symbols: '!@#$%^&*()-_=+[]{};:,.?/',
} as const

/** Characters that are easy to confuse when read or typed: I l 1 | O 0 o. */
const AMBIGUOUS = new Set('Il1|O0o'.split(''))

export type PasswordOptions = {
  length: number
  lower: boolean
  upper: boolean
  digits: boolean
  symbols: boolean
  /** Leave out look-alike characters (I, l, 1, O, 0, o). */
  avoidAmbiguous: boolean
}

export const PASSWORD_LENGTH = { min: 8, max: 64, default: 20 } as const

function charsets(opts: PasswordOptions): string[] {
  return (['lower', 'upper', 'digits', 'symbols'] as const)
    .filter((k) => opts[k])
    .map((k) => [...CHARSETS[k]].filter((c) => !opts.avoidAmbiguous || !AMBIGUOUS.has(c)).join(''))
}

/** A random password with at least one character from every selected set. */
export function generatePassword(opts: PasswordOptions): string {
  const sets = charsets(opts)
  if (sets.length === 0) throw new Error('Choose at least one character type.')
  const length = Math.min(PASSWORD_LENGTH.max, Math.max(PASSWORD_LENGTH.min, Math.floor(opts.length)))
  const pool = sets.join('')
  const chars = sets.map((set) => pick(set)) // guarantee each selected set appears
  while (chars.length < length) chars.push(pick(pool))
  return shuffle(chars).join('')
}

export function passwordEntropy(opts: PasswordOptions): number {
  const pool = charsets(opts).join('').length
  return pool > 0 ? opts.length * Math.log2(pool) : 0
}

export type PassphraseOptions = {
  words: number
  separator: string
  /** Capitalize each word ("Ocean-Fever-…"). */
  capitalize: boolean
  /** Append a random 2-digit number to one word. */
  includeNumber: boolean
}

export const PASSPHRASE_WORDS = { min: 3, max: 10, default: 5 } as const
export const WORDLIST_SIZE = wordlist.length

export function generatePassphrase(opts: PassphraseOptions): string {
  const count = Math.min(PASSPHRASE_WORDS.max, Math.max(PASSPHRASE_WORDS.min, Math.floor(opts.words)))
  const words = Array.from({ length: count }, () => {
    const w = pick(wordlist)
    return opts.capitalize ? w[0].toUpperCase() + w.slice(1) : w
  })
  if (opts.includeNumber) {
    const i = randomInt(words.length)
    words[i] = `${words[i]}${randomInt(90) + 10}`
  }
  return words.join(opts.separator)
}

export function passphraseEntropy(opts: PassphraseOptions): number {
  // Each word is uniform over the list; the number adds log2(90 values × position choices).
  return opts.words * Math.log2(WORDLIST_SIZE) + (opts.includeNumber ? Math.log2(90 * opts.words) : 0)
}

export type Strength = { label: 'Weak' | 'Fair' | 'Strong' | 'Very strong'; level: 1 | 2 | 3 | 4 }

export function strengthOf(bits: number): Strength {
  if (bits < 45) return { label: 'Weak', level: 1 }
  if (bits < 65) return { label: 'Fair', level: 2 }
  if (bits < 90) return { label: 'Strong', level: 3 }
  return { label: 'Very strong', level: 4 }
}

/** Units crackTime speaks in, so the app can say them in its own language (crackTimeParts). */
export type CrackUnit = 'second' | 'minute' | 'hour' | 'day' | 'year' | 'thousandYears' | 'millionYears' | 'billionYears'
export type CrackTime = { kind: 'instant' } | { kind: 'universe' } | { kind: 'about'; count: number; unit: CrackUnit }

/** How long the average crack would take, as data: "about {count} {unit}", instantly, or forever. */
export function crackTimeParts(bits: number, guessesPerSecond = 1e10): CrackTime {
  const seconds = 2 ** (bits - 1) / guessesPerSecond
  const about = (n: number, unit: CrackUnit): CrackTime => ({ kind: 'about', count: Math.max(1, Math.round(n)), unit })
  const YEAR = 365 * 86_400
  const years = seconds / YEAR
  if (seconds < 1) return { kind: 'instant' }
  if (seconds < 60) return about(seconds, 'second')
  if (seconds < 3600) return about(seconds / 60, 'minute')
  if (seconds < 86_400) return about(seconds / 3600, 'hour')
  if (seconds < YEAR) return about(seconds / 86_400, 'day')
  if (years < 1e3) return about(years, 'year')
  if (years < 1e6) return about(years / 1e3, 'thousandYears')
  if (years < 1e9) return about(years / 1e6, 'millionYears')
  if (years < 13.8e9) return about(years / 1e9, 'billionYears')
  return { kind: 'universe' }
}

const UNIT_WORDS: Record<CrackUnit, string> = {
  second: 'second',
  minute: 'minute',
  hour: 'hour',
  day: 'day',
  year: 'year',
  thousandYears: 'thousand years',
  millionYears: 'million years',
  billionYears: 'billion years',
}

/** Average time to guess, assuming a fast offline attack of 10 billion guesses per second. */
export function crackTime(bits: number, guessesPerSecond = 1e10): string {
  const time = crackTimeParts(bits, guessesPerSecond)
  if (time.kind === 'instant') return 'instantly'
  if (time.kind === 'universe') return 'longer than the age of the universe'
  const unit = UNIT_WORDS[time.unit]
  return `about ${time.count.toLocaleString('en-US')} ${unit}${time.count === 1 || unit.endsWith('years') ? '' : 's'}`
}
