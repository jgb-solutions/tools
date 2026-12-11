import { describe, expect, it } from 'bun:test'
import { INITIAL_PUSH_STATE, needsRegister, noteRoute, parsePushState, type PushState, RESYNC_MS, shouldOffer } from './push-core'

const on: PushState = { choice: 'on', offered: true, token: 'ExponentPushToken[a]', locale: 'en', syncedAt: 1_000 }

describe('parsePushState', () => {
  it('reads what was stored, and starts over on anything damaged', () => {
    expect(parsePushState(JSON.stringify(on))).toEqual(on)
    expect(parsePushState(null)).toEqual(INITIAL_PUSH_STATE)
    expect(parsePushState('{not json')).toEqual(INITIAL_PUSH_STATE)
    expect(parsePushState(JSON.stringify({ choice: 'maybe' }))).toEqual(INITIAL_PUSH_STATE)
  })
})

describe('needsRegister', () => {
  it('only when notes are on', () => {
    expect(needsRegister({ ...on, choice: 'off' }, 'x', 'en', 0)).toBe(false)
    expect(needsRegister(INITIAL_PUSH_STATE, 'x', 'en', 0)).toBe(false)
  })
  it('when the token or language changed, or a day passed', () => {
    expect(needsRegister(on, on.token!, 'en', 2_000)).toBe(false)
    expect(needsRegister(on, 'ExponentPushToken[b]', 'en', 2_000)).toBe(true)
    expect(needsRegister(on, on.token!, 'fr', 2_000)).toBe(true)
    expect(needsRegister(on, on.token!, 'en', 1_000 + RESYNC_MS)).toBe(true)
    expect(needsRegister({ ...on, syncedAt: null }, on.token!, 'en', 2_000)).toBe(true)
  })
})

describe('shouldOffer', () => {
  it('once, on the second tool opened, if never asked', () => {
    expect(shouldOffer(INITIAL_PUSH_STATE, 1)).toBe(false)
    expect(shouldOffer(INITIAL_PUSH_STATE, 2)).toBe(true)
    expect(shouldOffer(INITIAL_PUSH_STATE, 3)).toBe(false)
    expect(shouldOffer({ ...INITIAL_PUSH_STATE, offered: true }, 2)).toBe(false)
    expect(shouldOffer({ ...INITIAL_PUSH_STATE, choice: 'off' }, 2)).toBe(false)
  })
})

describe('noteRoute', () => {
  it('opens only screens the app has', () => {
    expect(noteRoute('/qr', ['/qr', '/language'])).toBe('/qr')
    expect(noteRoute('/admin', ['/qr'])).toBe('/')
    expect(noteRoute('https://evil.example', ['/qr'])).toBe('/')
    expect(noteRoute(undefined, ['/qr'])).toBe('/')
  })
})
