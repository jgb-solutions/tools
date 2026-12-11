import { describe, expect, it } from 'bun:test'
import { en } from '@jgb/core/messages/en'
import { buildQrPayload } from '@jgb/core/qr-payloads'
import { qrColorWarning } from '@jgb/core/qr-style'
import { coreText, crackTimeText, duration, waitIn } from './core-text'
import { translatorFor } from './i18n-core'

const t = translatorFor('en')

describe('coreText', () => {
  it('says known messages from the catalog, with their values', () => {
    expect(coreText('Domain not found.', t)).toBe(en.serverText.domainNotFound)
    expect(coreText('No response within 8s.', t)).toBe('No response within 8s.')
    expect(coreText('The page answered HTTP 404; crawlers may not show a preview at all.', t)).toContain('404')
    expect(coreText("The og:image couldn't be loaded: Domain not found.", t)).toBe(
      `The og:image couldn’t be loaded: ${en.serverText.domainNotFound}`,
    )
  })

  it('translates what core functions return', () => {
    const payload = buildQrPayload('url', { url: '' }, () => null)
    expect(payload.ok).toBe(false)
    if (!payload.ok) expect(coreText(payload.error, t)).toBe(en.qrErrors.enterLink)
    expect(coreText(qrColorWarning('#ffffff', '#fefefe') ?? '', t)).toContain('Low contrast')
  })

  it('passes unknown text through unchanged', () => {
    expect(coreText('Something new from the server.', t)).toBe('Something new from the server.')
  })
})

describe('numbers in words', () => {
  it('wait, duration and crack time', () => {
    expect(waitIn(1, t)).toBe('1 second')
    expect(waitIn(30, t)).toBe('30 seconds')
    expect(waitIn(150, t)).toBe('3 minutes')
    expect(duration(45, t)).toBe('45 sec')
    expect(duration(180, t)).toBe('3 min')
    expect(duration(200, t)).toBe('3 min 20 sec')
    expect(crackTimeText(1, t)).toBe('instantly')
    expect(crackTimeText(40, t)).toBe('about 55 seconds')
    expect(crackTimeText(200, t)).toBe(en.coreText.crackUniverse)
  })
})
