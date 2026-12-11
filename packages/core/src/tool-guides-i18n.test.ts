import { describe, expect, it } from 'bun:test'
import { GUIDES } from './tool-guides'
import { GUIDES_BY_LOCALE, localizedGuide } from './tool-guides-i18n'
import { TOOL_INFO } from './tools'

/** Every translated guide has the English one's shape: same steps, same tips, same app variants. */
describe('translated guides', () => {
  for (const locale of ['fr', 'es'] as const) {
    it(`${locale} matches English step for step`, () => {
      for (const { id } of TOOL_INFO) {
        const source = GUIDES[id]
        const tr = GUIDES_BY_LOCALE[locale][id]
        expect(tr.steps.length).toBe(source.steps.length)
        expect(tr.tips.length).toBe(source.tips.length)
        source.steps.forEach((step, i) => {
          const t = tr.steps[i]
          expect(Boolean(t.app)).toBe(Boolean(step.app))
          expect(Boolean(t.app?.title)).toBe(Boolean(step.app?.title))
          expect(Boolean(t.app?.text)).toBe(Boolean(step.app?.text))
          expect(t.title.trim().length).toBeGreaterThan(0)
          expect(t.text.trim().length).toBeGreaterThan(0)
        })
        source.tips.forEach((tip, i) => expect(typeof tr.tips[i]).toBe(typeof tip))
      }
    })

    it(`${locale} never repeats the English text`, () => {
      for (const { id } of TOOL_INFO) {
        expect(localizedGuide(id, 'app', locale).steps.map((s) => s.text)).not.toEqual(
          localizedGuide(id, 'app', 'en').steps.map((s) => s.text),
        )
      }
    })
  }

  it('English is the source guide', () => {
    expect(localizedGuide('image', 'app', 'en').steps[1].text).toMatch(/Tap “Choose photos”/)
  })
})
