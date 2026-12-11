import QRCode from 'qrcode'
import { describe, expect, it } from 'bun:test'
import { addQrLogo, isHexColor, qrColorWarning, qrContrast } from './qr-style'

describe('qrContrast / qrColorWarning', () => {
  it('passes dark on light and flags low contrast or inverted colors', () => {
    expect(qrContrast('#000000', '#ffffff').ratio).toBeCloseTo(21)
    expect(qrColorWarning('#0f172a', '#ffffff')).toBeNull()
    expect(qrColorWarning('#cccccc', '#ffffff')).toMatch(/Low contrast/)
    expect(qrColorWarning('#ffffff', '#0f172a')).toMatch(/Light codes/)
    expect(qrColorWarning('red', '#ffffff')).toMatch(/#0f172a/)
  })

  it('accepts only #rrggbb', () => {
    expect(isHexColor('#0F172a')).toBe(true)
    expect(isHexColor('#fff')).toBe(false)
  })
})

describe('addQrLogo', () => {
  it('puts the logo on a background square in the middle of the code', async () => {
    const svg = await QRCode.toString('https://example.com', { type: 'svg', errorCorrectionLevel: 'H', margin: 2 })
    const size = Number(svg.match(/viewBox="0 0 (\d+) /)![1])
    const out = addQrLogo(svg, 'data:image/png;base64,AAAA', '#ffffff')
    expect(out.endsWith('</svg>')).toBe(true)
    const image = out.match(/<image href="data:image\/png;base64,AAAA" x="([\d.]+)" y="([\d.]+)" width="([\d.]+)"/)!
    const [x, , width] = image.slice(1).map(Number)
    expect(x + width / 2).toBeCloseTo(size / 2)
    expect(out).toContain('fill="#ffffff"')
  })

  it('leaves an unknown SVG unchanged and never lets the URL break out of its attribute', () => {
    expect(addQrLogo('<svg></svg>', 'x', '#fff')).toBe('<svg></svg>')
    expect(addQrLogo('<svg viewBox="0 0 10 10"></svg>', 'a"onload="x', '#ffffff')).toContain('href="a%22onload=%22x"')
  })
})
