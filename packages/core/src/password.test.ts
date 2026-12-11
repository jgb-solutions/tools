import { describe, expect, it } from 'bun:test'
import {
  CHARSETS,
  crackTime,
  crackTimeParts,
  generatePassphrase,
  generatePassword,
  passphraseEntropy,
  passwordEntropy,
  randomInt,
  strengthOf,
  WORDLIST_SIZE,
  type PasswordOptions,
} from './password'

const ALL: PasswordOptions = { length: 20, lower: true, upper: true, digits: true, symbols: true, avoidAmbiguous: false }

describe('randomInt', () => {
  it('stays in range and is roughly uniform', () => {
    const counts = new Array(6).fill(0)
    for (let i = 0; i < 60_000; i++) counts[randomInt(6)]++
    for (const c of counts) expect(Math.abs(c - 10_000)).toBeLessThan(600) // ±6%
  })

  it('rejects bad bounds', () => {
    expect(() => randomInt(0)).toThrow()
    expect(() => randomInt(1.5)).toThrow()
  })
})

describe('generatePassword', () => {
  it('has the requested length and every selected character type', () => {
    for (let i = 0; i < 200; i++) {
      const p = generatePassword(ALL)
      expect(p).toHaveLength(20)
      for (const set of Object.values(CHARSETS)) expect([...p].some((c) => set.includes(c))).toBe(true)
    }
  })

  it('only uses the selected types', () => {
    const p = generatePassword({ ...ALL, upper: false, symbols: false, length: 40 })
    expect(p).toMatch(/^[a-z0-9]+$/)
  })

  it('can avoid look-alike characters', () => {
    const p = [...Array(50)].map(() => generatePassword({ ...ALL, avoidAmbiguous: true, length: 64 })).join('')
    expect(p).not.toMatch(/[Il1|O0o]/)
  })

  it('clamps the length and needs at least one type', () => {
    expect(generatePassword({ ...ALL, length: 3 })).toHaveLength(8)
    expect(generatePassword({ ...ALL, length: 500 })).toHaveLength(64)
    expect(() => generatePassword({ ...ALL, lower: false, upper: false, digits: false, symbols: false })).toThrow()
  })

  it('computes entropy from the pool size', () => {
    expect(passwordEntropy({ ...ALL, upper: false, symbols: false, digits: false, length: 10 })).toBeCloseTo(10 * Math.log2(26))
  })
})

describe('generatePassphrase', () => {
  it('joins the requested number of words', () => {
    const p = generatePassphrase({ words: 5, separator: '-', capitalize: false, includeNumber: false })
    expect(p.split('-')).toHaveLength(5)
    expect(p).toMatch(/^[a-z]+(-[a-z]+){4}$/)
  })

  it('capitalizes and adds a number when asked', () => {
    const p = generatePassphrase({ words: 4, separator: ' ', capitalize: true, includeNumber: true })
    const words = p.split(' ')
    expect(words).toHaveLength(4)
    expect(words.every((w) => /^[A-Z][a-z]+\d{0,2}$/.test(w))).toBe(true)
    expect(words.filter((w) => /\d{2}$/.test(w))).toHaveLength(1)
  })

  it('computes entropy from the word list', () => {
    expect(WORDLIST_SIZE).toBe(2048)
    expect(passphraseEntropy({ words: 5, separator: '-', capitalize: true, includeNumber: false })).toBe(55)
  })
})

describe('strength and crack time', () => {
  it('labels strength by entropy', () => {
    expect(strengthOf(30).label).toBe('Weak')
    expect(strengthOf(55).label).toBe('Fair')
    expect(strengthOf(80).label).toBe('Strong')
    expect(strengthOf(128).label).toBe('Very strong')
  })

  it('describes crack time in plain words', () => {
    expect(crackTime(20)).toBe('instantly')
    expect(crackTime(40)).toBe('about 55 seconds') // 2^39 / 1e10
    expect(crackTime(45)).toBe('about 29 minutes')
    expect(crackTime(55)).toBe('about 21 days')
    expect(crackTime(70)).toBe('about 2 thousand years')
    expect(crackTime(90)).toBe('about 2 billion years')
    expect(crackTime(200)).toBe('longer than the age of the universe')
  })
})

describe('crackTimeParts', () => {
  it('gives the same answer as crackTime, as data', () => {
    expect(crackTimeParts(0)).toEqual({ kind: 'instant' })
    expect(crackTimeParts(40)).toEqual({ kind: 'about', count: 55, unit: 'second' })
    expect(crackTime(40)).toBe('about 55 seconds')
    expect(crackTimeParts(200)).toEqual({ kind: 'universe' })
  })
})
