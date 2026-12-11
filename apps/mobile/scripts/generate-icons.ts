/**
 * Render the app icon, Android adaptive-icon layers, splash logo and favicon from the logo in
 * @jgb/core/brand, so the app matches the website exactly.
 *
 *   bun run icons          # writes apps/mobile/assets/*.png
 */
import { BRAND_COLORS, iconSvg, logoSvg, markSvg } from '@jgb/core/brand'
import { chromium } from '@playwright/test'
import { statSync } from 'node:fs'
import { join } from 'node:path'

const OUT = join(import.meta.dirname, '..', 'assets')

const page = (svg: string, size: number, background = 'transparent') =>
  `<!doctype html><html><body style="margin:0;width:${size}px;height:${size}px;display:flex;align-items:center;justify-content:center;background:${background}">${svg}</body></html>`

/** An SVG stretched to fill the square. */
const fill = (svg: string) => svg.replace('<svg', '<svg width="100%" height="100%" style="display:block"')

type Asset = { file: string; size: number; html: string; transparent?: boolean }

const ASSETS: Asset[] = [
  // iOS/universal icon: full-bleed square (the OS applies its own mask). The orange wrench on ink.
  { file: 'icon.png', size: 1024, html: page(fill(iconSvg({ rounded: false })), 1024) },
  // Android adaptive icon: ink background layer + the wrench inside the 66% safe zone.
  { file: 'android-icon-background.png', size: 512, html: page('', 512, BRAND_COLORS.ink) },
  { file: 'android-icon-foreground.png', size: 512, transparent: true, html: page(fill(markSvg(BRAND_COLORS.orange, 0.42)), 512) },
  {
    file: 'android-icon-monochrome.png',
    size: 432,
    transparent: true,
    html: page(fill(markSvg('#ffffff', 0.42)), 432),
  },
  // Android notification icon: a white silhouette on transparent (the OS tints it with the brand
  // orange from app.json), filling most of its 96 px square as Android's guidelines ask.
  {
    file: 'notification-icon.png',
    size: 96,
    transparent: true,
    html: page(fill(markSvg('#ffffff', 0.8)), 96),
  },
  // Splash: the stacked logo; the dark background color comes from app.json.
  {
    file: 'splash-icon.png',
    size: 512,
    transparent: true,
    html: page(logoSvg('stacked').replace('<svg', '<svg style="width:60%;height:auto;display:block"'), 512),
  },
  { file: 'favicon.png', size: 48, transparent: true, html: page(fill(iconSvg()), 48) },
]

const browser = await chromium.launch()
try {
  for (const a of ASSETS) {
    const p = await browser.newPage({ viewport: { width: a.size, height: a.size }, deviceScaleFactor: 1 })
    await p.setContent(a.html)
    const path = join(OUT, a.file)
    await p.screenshot({ path, omitBackground: a.transparent ?? false })
    await p.close()
    console.log(`✓ ${a.file} (${a.size}×${a.size}, ${Math.round(statSync(path).size / 1024)} KB)`)
  }
} finally {
  await browser.close()
}
