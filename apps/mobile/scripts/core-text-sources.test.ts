import { describe, expect, it } from 'bun:test'
import { CORE_TEXT_PATTERNS } from '../src/lib/core-text'

/**
 * The app translates English messages from @jgb/core by matching their text (src/lib/core-text.ts).
 * This reads core's sources so a new or reworded message fails here instead of showing in English.
 */
const CORE = `${import.meta.dir}/../../../packages/core/src`

/** Files whose English messages reach the app (as errors, issues or form hints). */
const SOURCES = [
  'outbound/fetch-errors.ts',
  'outbound/url-safety.ts',
  'outbound/safe-fetch.ts',
  'outbound/link-preview.ts',
  'link-meta.ts',
  'qr-payloads.ts',
  'qr-style.ts',
  'rpc/contract.ts',
]

/** Every sentence-like string literal in a source file, with `${…}` filled by a sample value. */
async function messagesIn(file: string): Promise<string[]> {
  const code = (await Bun.file(`${CORE}/${file}`).text())
    .split('\n')
    .filter((line) => !/^\s*(\/\/|\*|\/\*\*)/.test(line))
    .join('\n')
  const literals = [...code.matchAll(/'([^'\n]*)'|"([^"\n]*)"|`([^`]*)`/g)].map((m: RegExpMatchArray) => m[1] ?? m[2] ?? m[3])
  return literals.map((s) => s.replace(/\$\{[^}]*\}/g, '42')).filter((s) => /^(?:[A-Z]|og:)/.test(s) && s.includes(' ') && /[.)]$/.test(s))
}

describe('coreText patterns', () => {
  for (const file of SOURCES) {
    it(`knows every message in ${file}`, async () => {
      const messages = await messagesIn(file)
      expect(messages.length).toBeGreaterThan(0)
      const unknown = messages.filter((m) => !CORE_TEXT_PATTERNS.some((p) => p.test(m)))
      expect(unknown).toEqual([])
    })
  }
})
