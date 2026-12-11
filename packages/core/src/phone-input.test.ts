import { describe, expect, it } from 'bun:test'
import { normalizePhoneInput } from './phone-input'

describe('normalizePhoneInput', () => {
  it('keeps normal input unchanged', () => {
    expect(normalizePhoneInput('555 123 4567')).toBe('555 123 4567')
    expect(normalizePhoneInput('+509 3456 7890')).toBe('+509 3456 7890')
    expect(normalizePhoneInput('')).toBe('')
  })

  it('starts from the last "+" when a full number lands after existing digits', () => {
    expect(normalizePhoneInput('1 23+509 3456 7890')).toBe('+509 3456 7890')
    expect(normalizePhoneInput('+1 555+44 7400 123456')).toBe('+44 7400 123456')
  })
})
