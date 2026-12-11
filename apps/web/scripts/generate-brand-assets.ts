/**
 * Generate the website's icons from the logo in @jgb/core/brand, into public/:
 *   favicon.svg (modern browsers), favicon.ico (16/32/48 px), apple-touch-icon.png (180 px),
 *   icon-192.png / icon-512.png and icon-maskable-512.png (web app manifest).
 *
 * And into branding/ at the repo root (social profiles, press, store listings): every logo variant
 * as SVG and PNG, profile pictures, and banners sized for LinkedIn, X, Facebook and YouTube.
 * branding/README.md says which file goes where.
 *
 *   bun run brand:assets
 *
 * Re-run after changing the logo. The files are committed, so builds don't need a browser.
 */
import { chromium, type Page } from '@playwright/test'
import { BRAND_COLORS, iconSvg, logoColors, logoLayout, logoSvg, markSvg, type LogoVariant } from '@jgb/core/brand'
import { copyFileSync, mkdirSync, statSync, writeFileSync } from 'node:fs'
import { SITE } from '../src/site'

const OUT = 'public'
const BRANDING = '../../branding'

/** The banners' line under the logo (kept short: banners are small on phones). */
const BANNER_TAGLINE = 'Free, private online tools that just work.'
/** Google Play's feature graphic: Play's metadata policy bars "free" and other promotional words in store images. */
const PLAY_TAGLINE = 'Private online tools that just work.'

const BACKGROUND = `radial-gradient(60% 120% at 85% 120%, ${BRAND_COLORS.orange}40, transparent 70%), ${BRAND_COLORS.night}`
const FONT = "-apple-system,'Segoe UI',Roboto,Helvetica,Arial,sans-serif"
/** Logo colours per background: the orange wrench with a white or ink TOOLS. */
const TONES = { dark: logoColors('TOOLS', 'dark'), light: logoColors('TOOLS', 'light') } as const

async function png(tab: Page, svg: string, size: number): Promise<Buffer> {
  await tab.setViewportSize({ width: size, height: size })
  await tab.setContent(
    `<!doctype html><html><body style="margin:0;background:transparent">${svg.replace('<svg', `<svg width="${size}" height="${size}" style="display:block"`)}</body></html>`,
  )
  return tab.screenshot({ omitBackground: true, type: 'png' })
}

/** An .ico holding PNG images (supported by every current browser and Windows). */
function ico(images: { size: number; data: Buffer }[]): Buffer {
  const header = Buffer.alloc(6)
  header.writeUInt16LE(0, 0) // reserved
  header.writeUInt16LE(1, 2) // type: icon
  header.writeUInt16LE(images.length, 4)
  let offset = 6 + 16 * images.length
  const entries = images.map(({ size, data }) => {
    const e = Buffer.alloc(16)
    e.writeUInt8(size >= 256 ? 0 : size, 0)
    e.writeUInt8(size >= 256 ? 0 : size, 1)
    e.writeUInt16LE(1, 4) // color planes
    e.writeUInt16LE(32, 6) // bits per pixel
    e.writeUInt32LE(data.length, 8)
    e.writeUInt32LE(offset, 12)
    offset += data.length
    return e
  })
  return Buffer.concat([header, ...entries, ...images.map((i) => i.data)])
}

/**
 * A banner: the logo and the tagline centred in the area every device shows (`safe`), on the dark
 * brand background, with a large faint wrench at the right edge.
 */
function bannerHtml({
  width,
  height,
  safe,
  tagline = BANNER_TAGLINE,
}: {
  width: number
  height: number
  safe: { width: number; height: number }
  tagline?: string
}): string {
  // Sized from the safe area's height, capped by its width, so short and tall banners both balance.
  const logoWidth = Math.min(safe.width * 0.62, safe.height * 2.6)
  // The tagline fits on one line inside the safe area (about 24 of its font size wide per safe width).
  const taglineSize = Math.round(Math.min(logoWidth * 0.06, safe.width / 24))
  const logo = logoSvg('horizontal').replace('<svg', `<svg width="${Math.round(logoWidth)}" style="display:block"`)
  // The badge stays in the margin outside the safe area, so it never sits behind the logo.
  const badgeSize = Math.round(Math.min(height * 1.4, (width - safe.width) * 0.8))
  const badge = markSvg(BRAND_COLORS.orange, 0.9).replace(
    '<svg',
    `<svg width="${badgeSize}" height="${badgeSize}" style="position:absolute;right:${Math.round(-badgeSize * 0.2)}px;bottom:${Math.round(-badgeSize * 0.25)}px;opacity:.1"`,
  )
  return `<!doctype html><html><body style="margin:0">
<div style="position:relative;overflow:hidden;width:${width}px;height:${height}px;display:flex;align-items:center;justify-content:center;background:${BACKGROUND};font-family:${FONT}">
  ${badge}
  <div style="position:relative;display:flex;flex-direction:column;align-items:center;gap:${Math.round(taglineSize * 0.9)}px">
    ${logo}
    <p style="margin:0;font-size:${taglineSize}px;line-height:1.3;font-weight:600;color:#E2E8F0;text-align:center;white-space:nowrap">${tagline}</p>
  </div>
</div></body></html>`
}

/** A square post or profile card: the stacked logo, the tagline and the address. */
function squareHtml(size: number): string {
  const logo = logoSvg('stacked').replace('<svg', `<svg width="${Math.round(size * 0.6)}" style="display:block"`)
  return `<!doctype html><html><body style="margin:0">
<div style="width:${size}px;height:${size}px;box-sizing:border-box;padding:${size * 0.1}px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:${size * 0.06}px;background:${BACKGROUND};font-family:${FONT};text-align:center">
  ${logo}
  <p style="margin:0;font-size:${size * 0.042}px;line-height:1.35;font-weight:600;color:#E2E8F0;max-width:${size * 0.86}px">${BANNER_TAGLINE}</p>
  <p style="margin:0;font-size:${size * 0.034}px;font-weight:700;color:${BRAND_COLORS.orange}">${new URL(SITE.url).host}</p>
</div></body></html>`
}

async function shot(tab: Page, html: string, width: number, height: number, scale = 1): Promise<Buffer> {
  await tab.setViewportSize({ width, height })
  await tab.setContent(html)
  return tab.screenshot({ type: 'png', scale: scale === 1 ? 'css' : 'device' })
}

/** A logo variant as a transparent PNG `width` pixels wide. */
async function logoPng(tab: Page, svg: string, variant: LogoVariant, width: number): Promise<Buffer> {
  const [, , w, h] = logoLayout(variant).viewBox
  const height = Math.round((width * h) / w)
  await tab.setViewportSize({ width, height })
  await tab.setContent(
    `<!doctype html><html><body style="margin:0;background:transparent">${svg.replace('<svg', `<svg width="${width}" height="${height}" style="display:block"`)}</body></html>`,
  )
  return tab.screenshot({ omitBackground: true, type: 'png' })
}

function save(name: string, data: Buffer | string, dir = OUT) {
  const path = `${dir}/${name}`
  writeFileSync(path, data)
  console.log(`✓ ${path} (${(statSync(path).size / 1024).toFixed(1)} KB)`)
}

const browser = await chromium.launch()
try {
  const tab = await browser.newPage({ deviceScaleFactor: 1 })
  const favicon = iconSvg()
  save('favicon.svg', favicon)
  // One at a time: png() resizes and reloads the shared tab.
  const icoImages = []
  for (const size of [16, 32, 48]) icoImages.push({ size, data: await png(tab, favicon, size) })
  save('favicon.ico', ico(icoImages))
  // iOS rounds the corners itself, so the touch icon is a full square.
  save('apple-touch-icon.png', await png(tab, iconSvg({ rounded: false }), 180))
  save('icon-192.png', await png(tab, iconSvg(), 192))
  save('icon-512.png', await png(tab, iconSvg(), 512))
  // Maskable: Android may crop to a circle, so the tile is full-bleed and the wrench sits inside the safe zone.
  save('icon-maskable-512.png', await png(tab, iconSvg({ rounded: false, fill: 0.5 }), 512))
  save('logo.svg', logoSvg('horizontal'))

  // branding/: the same logo for everywhere outside the website.
  mkdirSync(BRANDING, { recursive: true })
  const variants: [LogoVariant, string][] = [
    ['horizontal', 'logo'],
    ['stacked', 'logo-stacked'],
    ['mark', 'logo-mark'],
  ]
  for (const [variant, name] of variants) {
    for (const tone of ['dark', 'light'] as const) {
      const svg = logoSvg(variant, TONES[tone])
      save(`${name}-on-${tone}.svg`, svg, BRANDING)
      save(`${name}-on-${tone}.png`, await logoPng(tab, svg, variant, 2000), BRANDING)
    }
  }
  save('icon.svg', favicon, BRANDING)
  save('icon-1024.png', await png(tab, favicon, 1024), BRANDING)
  // Profile pictures: full-bleed squares, since every platform crops them to a circle or rounds them.
  // The wrench is smaller than on the app icon so a circle crop keeps all of it.
  save('profile-400.png', await png(tab, iconSvg({ rounded: false, fill: 0.52 }), 400), BRANDING)
  save('profile-1080.png', await png(tab, iconSvg({ rounded: false, fill: 0.52 }), 1080), BRANDING)
  // Google Play's store icon: a full square (Play rounds the corners itself), like the app icon.
  save('play-store-icon-512.png', await png(tab, iconSvg({ rounded: false }), 512), BRANDING)
  // The share image is the homepage's (made by `bun run og:images`).
  copyFileSync(`${OUT}/og/home.jpg`, `${BRANDING}/share-1200x630.jpg`)
  console.log(`✓ ${BRANDING}/share-1200x630.jpg (copied from ${OUT}/og/home.jpg)`)
  save('post-1080.png', await shot(tab, squareHtml(1080), 1080, 1080), BRANDING)
  // Banners at each platform's recommended size; the small LinkedIn one at 2× so it stays sharp.
  const banners: {
    name: string
    width: number
    height: number
    safe: { width: number; height: number }
    scale?: number
    tagline?: string
  }[] = [
    { name: 'linkedin-banner-1128x191.png', width: 1128, height: 191, safe: { width: 760, height: 150 }, scale: 2 },
    { name: 'x-header-1500x500.png', width: 1500, height: 500, safe: { width: 1100, height: 300 } },
    { name: 'facebook-cover-1640x624.png', width: 1640, height: 624, safe: { width: 1100, height: 420 } },
    { name: 'youtube-banner-2560x1440.png', width: 2560, height: 1440, safe: { width: 1546, height: 423 } },
    // Google Play's feature graphic; Play may crop its edges, so the logo keeps to the middle. Its own
    // tagline, without "Free" (Play's store listing policy).
    { name: 'play-feature-graphic-1024x500.png', width: 1024, height: 500, safe: { width: 760, height: 300 }, tagline: PLAY_TAGLINE },
  ]
  for (const b of banners) {
    const page = await browser.newPage({ deviceScaleFactor: b.scale ?? 1 })
    save(b.name, await shot(page, bannerHtml(b), b.width, b.height, b.scale), BRANDING)
    await page.close()
  }
} finally {
  await browser.close()
}
