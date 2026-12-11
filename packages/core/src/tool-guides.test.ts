import { describe, expect, it } from 'bun:test'
import { guideFor } from './tool-guides'
import { TOOL_INFO } from './tools'

describe('guideFor', () => {
  it('has at least three steps for every tool on both platforms', () => {
    for (const t of TOOL_INFO) {
      for (const platform of ['web', 'app'] as const) {
        const g = guideFor(t.id, platform)
        expect(g.steps.length).toBeGreaterThanOrEqual(3)
        expect(g.steps.every((s) => s.title && s.text)).toBe(true)
        expect(g.tips.every((tip) => typeof tip === 'string' && tip.length > 0)).toBe(true)
      }
    }
  })

  it('uses app wording where the controls differ', () => {
    expect(guideFor('image', 'web').steps[1].text).toMatch(/Drag them onto the box/)
    expect(guideFor('image', 'app').steps[1].text).toMatch(/Tap “Choose photos”/)
    expect(guideFor('image', 'app').steps[1].title).toBe('Add your images')
  })

  it('never tells app users to click or drag', () => {
    for (const t of TOOL_INFO) {
      const g = guideFor(t.id, 'app')
      expect([...g.steps.map((s) => s.text), ...g.tips].join(' ')).not.toMatch(/\b(click|drag|on the right)\b/i)
    }
  })
})
