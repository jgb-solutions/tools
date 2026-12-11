import { describe, expect, it } from 'bun:test'
import { isNoise, reportPath, scrubText, stripQuery, toErrorReport } from './error-scrub'

describe('stripQuery', () => {
  it('drops the query string and fragment', () => {
    expect(stripQuery('https://tools.jgb.solutions/is-it-down?site=secret.example#x')).toBe('https://tools.jgb.solutions/is-it-down')
    expect(stripQuery('/qr?text=secret')).toBe('/qr')
  })
})

describe('scrubText', () => {
  it('strips queries from URLs inside messages and stacks', () => {
    expect(scrubText('Failed to load https://example.com/a?phone=5551234 (see /x)')).toBe('Failed to load https://example.com/a (see /x)')
    expect(scrubText('at f (https://tools.jgb.solutions/assets/main.js?v=1#L2:10)')).toBe(
      'at f (https://tools.jgb.solutions/assets/main.js)',
    )
  })
})

describe('reportPath', () => {
  it('keeps the path only, and nothing of admin pages', () => {
    expect(reportPath('/text?phone=5551234')).toBe('/text')
    expect(reportPath('/admin/tools/is-it-down/domains/secret.example')).toBe('/admin')
  })
})

describe('toErrorReport', () => {
  it('builds a scrubbed report from an Error', () => {
    const error = new TypeError('Bad URL https://example.com/?q=secret')
    error.stack = 'TypeError: Bad URL https://example.com/?q=secret\n    at run (https://tools.jgb.solutions/assets/x.js?v=2:1:5)'
    expect(toErrorReport(error, { source: 'web', path: '/is-it-down?site=secret', release: 'abc', platform: null })).toEqual({
      source: 'web',
      name: 'TypeError',
      message: 'Bad URL https://example.com/',
      stack: 'TypeError: Bad URL https://example.com/\n    at run (https://tools.jgb.solutions/assets/x.js)',
      path: '/is-it-down',
      release: 'abc',
      platform: null,
    })
  })

  it('handles non-errors', () => {
    expect(toErrorReport('boom', { source: 'app', path: null, release: null, platform: 'ios' })).toMatchObject({
      name: 'Error',
      message: 'boom',
      stack: null,
      platform: 'ios',
    })
  })
})

describe('isNoise', () => {
  it('ignores the ResizeObserver warning and extension errors', () => {
    const base = toErrorReport(new Error('ResizeObserver loop limit exceeded'), { source: 'web', path: '/', release: null, platform: null })
    expect(isNoise(base)).toBe(true)
    expect(isNoise({ ...base, message: 'x', stack: 'at chrome-extension://abc/x.js' })).toBe(true)
    expect(isNoise({ ...base, message: 'x', stack: null })).toBe(false)
  })
})
