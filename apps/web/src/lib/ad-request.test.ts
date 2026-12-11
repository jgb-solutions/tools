import { describe, expect, test } from 'bun:test'
import { shouldPush } from './ad-request'

const ours = (wanted = false) => ({ ours: true, wanted })
const google = { ours: false, wanted: false }

describe('shouldPush', () => {
  test('pushes when the first unfilled <ins> is our wanted slot', () => {
    expect(shouldPush([ours(true), ours()])).toBe(true)
  })

  test("never pushes while Google's page-level unit is the first unfilled <ins>, or it would take our request", () => {
    expect(shouldPush([google, ours(true)])).toBe(false)
  })

  test('fills our slots above a wanted one first, in page order', () => {
    expect(shouldPush([ours(), ours(true)])).toBe(true)
  })

  test("doesn't push when no slot is wanted yet, or nothing is unfilled", () => {
    expect(shouldPush([ours(), ours()])).toBe(false)
    expect(shouldPush([])).toBe(false)
  })

  test("fills ours above Google's unit, then waits while Google's unit is first", () => {
    expect(shouldPush([ours(), google, ours(true)])).toBe(true)
    expect(shouldPush([google, ours(), ours(true)])).toBe(false)
  })
})
