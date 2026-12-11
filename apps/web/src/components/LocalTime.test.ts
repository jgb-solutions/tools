import { describe, expect, it } from 'bun:test'
import { utcText } from './LocalTime'

describe('utcText (hydration-safe date text)', () => {
  it('is locale-free and identical on every runtime', () => {
    expect(utcText(new Date('2026-09-27T19:39:00Z'))).toBe('Sep 27, 19:39 UTC')
    expect(utcText(new Date('2026-01-05T03:07:00Z'))).toBe('Jan 5, 03:07 UTC')
    expect(utcText(new Date('2026-12-31T23:59:59Z'), true)).toBe('Dec 31, 2026')
  })
})
