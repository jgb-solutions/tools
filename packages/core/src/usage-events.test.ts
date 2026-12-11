import { describe, expect, it } from 'bun:test'
import { isToolUse, isValidUsageEvent } from './usage-events'

describe('isValidUsageEvent', () => {
  it('accepts known events and dimensions', () => {
    expect(isValidUsageEvent('text', 'open_chat', 'whatsapp')).toBe(true)
    expect(isValidUsageEvent('is-it-down', 'check', 'down')).toBe(true)
    expect(isValidUsageEvent('is-it-down', 'clear_history', '')).toBe(true)
  })

  it('rejects page views, unknown tools/events and free-form dimensions', () => {
    expect(isValidUsageEvent('home', 'view', '')).toBe(false)
    expect(isValidUsageEvent('text', 'view', '')).toBe(false)
    expect(isValidUsageEvent('text', 'delete_everything', '')).toBe(false)
    expect(isValidUsageEvent('text', 'open_chat', '+15551234567')).toBe(false)
  })
})

describe('isToolUse', () => {
  it('counts real uses only', () => {
    expect(isToolUse('text', 'open_chat')).toBe(true)
    expect(isToolUse('text', 'copy_link')).toBe(true)
    expect(isToolUse('is-it-down', 'check')).toBe(true)
    expect(isToolUse('is-it-down', 'clear_history')).toBe(false)
  })
})
