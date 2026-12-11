/**
 * QR code styling shared by the website and the app: color checks and the center logo. Pure
 * functions with no dependencies, so the browser bundle stays small.
 */

/** A #rrggbb color. */
export const isHexColor = (value: string) => /^#[0-9a-f]{6}$/i.test(value)

/**
 * WCAG contrast ratio between the code and background colors, and whether the code is lighter than
 * its background ("inverted"), which some camera apps can't read. Both #rrggbb.
 */
export function qrContrast(fg: string, bg: string): { ratio: number; inverted: boolean } {
  const lum = (hex: string) => {
    const [r, g, b] = [1, 3, 5]
      .map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
      .map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4))
    return 0.2126 * r + 0.7152 * g + 0.0722 * b
  }
  const [a, b] = [lum(fg), lum(bg)]
  return { ratio: (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05), inverted: a > b }
}

/** A warning to show for colors that may not scan, or null when they're fine. */
export function qrColorWarning(fg: string, bg: string): string | null {
  if (!isHexColor(fg) || !isHexColor(bg)) return 'Use colors like #0f172a.'
  const { ratio, inverted } = qrContrast(fg, bg)
  if (ratio < 4)
    return `Low contrast (${ratio.toFixed(1)}:1): many phones won't be able to scan this. Use a darker code or a lighter background.`
  if (inverted) return 'Light codes on a dark background don’t scan in every camera app. Dark on light is safest.'
  return null
}

/** Share of the code's width the logo takes. With error correction "H" (up to 30% of the code can be
 * lost), a logo this size, covering about 5% of the code, still scans. */
export const QR_LOGO_SCALE = 0.22

/**
 * Places a logo in the middle of a QR code's SVG (as made by the `qrcode` package), on a rounded
 * square in the background color so the code's edges stay clean. `logo` is an image URL, normally a
 * data: URL, so the file stays self-contained. Use error correction "H" with a logo.
 */
export function addQrLogo(svg: string, logo: string, background: string): string {
  const viewBox = svg.match(/viewBox="0 0 (\d+(?:\.\d+)?) (\d+(?:\.\d+)?)"/)
  if (!viewBox) return svg
  const size = Number(viewBox[1])
  const box = size * QR_LOGO_SCALE
  const pad = box * 0.12
  const at = (size - box) / 2
  const bg = isHexColor(background) ? background : '#ffffff'
  const href = logo.replaceAll('"', '%22')
  const overlay =
    `<rect x="${at - pad}" y="${at - pad}" width="${box + 2 * pad}" height="${box + 2 * pad}" rx="${pad * 1.5}" fill="${bg}"/>` +
    `<image href="${href}" x="${at}" y="${at}" width="${box}" height="${box}" preserveAspectRatio="xMidYMid meet"/>`
  return svg.replace(/<\/svg>\s*$/, `${overlay}</svg>`)
}
