import { describe, expect, it } from 'bun:test'
import { iconSvg, JGB_MARK, logoLayout, logoSvg, markSvg, WRENCH_MARK } from './brand'

/** Parse "translate(x y) scale(s)". */
const parse = (t: string) => t.match(/-?[\d.]+/g)!.map(Number)

describe('brand', () => {
  it('one-line logo: TOOLS sits right of the wrench, vertically centred, 42% of its height', () => {
    const { viewBox, wordTransform, markPath } = logoLayout('horizontal')
    expect(markPath).toBe(WRENCH_MARK.d)
    const [tx, baseline, scale] = parse(wordTransform)
    const cap = 688 * scale
    expect(cap / WRENCH_MARK.height).toBeCloseTo(0.42, 2)
    expect(tx).toBeGreaterThan(WRENCH_MARK.x + WRENCH_MARK.width)
    expect(baseline - cap / 2).toBeCloseTo(WRENCH_MARK.y + WRENCH_MARK.height / 2, 0)
    expect(viewBox[3]).toBe(WRENCH_MARK.height)
  })

  it('stacked logo: TOOLS is centred under the wrench and fits in the frame', () => {
    const { viewBox, wordTransform } = logoLayout('stacked')
    const [tx, baseline, scale] = parse(wordTransform)
    const centre = tx + ((25 + 3027) / 2) * scale
    expect(centre).toBeCloseTo(WRENCH_MARK.x + WRENCH_MARK.width / 2, 0)
    expect(baseline - 688 * scale).toBeGreaterThan(WRENCH_MARK.y + WRENCH_MARK.height)
    expect(viewBox[1] + viewBox[3]).toBeGreaterThan(baseline)
    expect(viewBox[0]).toBeLessThanOrEqual(tx + 25 * scale)
  })

  it('the parent logo keeps the JGB letters with SOLUTIONS', () => {
    const { markPath, markFillRule, viewBox } = logoLayout('horizontal', { word: 'SOLUTIONS' })
    expect(markPath).toBe(JGB_MARK.d)
    expect(markFillRule).toBe('evenodd')
    expect(viewBox[3]).toBe(JGB_MARK.height)
    expect(logoSvg('horizontal', undefined, { word: 'SOLUTIONS' })).toContain('aria-label="JGB Solutions"')
  })

  it('produces standalone SVG markup', () => {
    expect(logoSvg('horizontal')).toMatch(/^<svg xmlns="http:\/\/www.w3.org\/2000\/svg" viewBox="[\d. ]+".*aria-label="Tools".*<\/svg>$/)
    expect(logoSvg('mark').match(/<path /g)).toHaveLength(1)
    expect(iconSvg()).toContain('rx="22"')
    expect(iconSvg({ rounded: false })).toContain('rx="0"')
    expect(iconSvg({ tile: 'orange' })).toContain('fill="#F7961D"/>')
    expect(markSvg().match(/<path /g)).toHaveLength(1)
  })
})
