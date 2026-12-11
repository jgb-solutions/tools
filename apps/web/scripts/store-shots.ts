/**
 * Google Play screenshots for the Android app: each raw emulator capture in apps/mobile/store/raw
 * (taken from the production build, ads off through Private DNS, never painted over) becomes a
 * captioned 1080×1920 image in apps/mobile/store/screenshots. The status and gesture bars are cropped
 * off; the caption is real text on the brand's night colour, with the wrench's orange as the accent.
 * Re-run after retaking the captures:
 *
 *   bun run store:shots        (from apps/web)
 */
import { chromium } from '@playwright/test'
import { mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'

// Run from apps/web, like the other scripts.
const RAW = '../mobile/store/raw'
const OUT = '../mobile/store/screenshots'

/**
 * Captions by capture, in upload order: what each screen lets you do, in plain words. Left out on
 * purpose: the home screen and Thumbnail (YouTube's logo and video artwork), Text Anyone (the
 * messaging apps' logos), Link Preview (other sites' images) and What's My IP (a real IP address).
 */
const CAPTIONS: Record<string, string> = {
  '1-qr': 'QR codes for <em>Wi-Fi, links and more</em>',
  '2-is-it-down': 'Is a website down? <em>Check now</em>',
  '3-password': 'Strong passwords <em>in one tap</em>',
  '4-image': 'Shrink photos <em>on your phone</em>',
  '5-word-counter': 'Count words <em>and characters</em>',
}

/** Bars cropped off a capture, as fractions of its height (status bar on top, gesture bar below). */
const CROP = { top: 0.05, bottom: 0.035 }

function html(caption: string, screen: string, width: number, height: number): string {
  const top = Math.round(height * CROP.top)
  const kept = height - top - Math.round(height * CROP.bottom)
  const scale = 700 / width
  return `<!doctype html><html><head><style>
    html, body { margin: 0; width: 1080px; height: 1920px; background: #020617; overflow: hidden; }
    body { display: flex; flex-direction: column; align-items: center;
      font-family: -apple-system, 'SF Pro Display', 'Helvetica Neue', Arial, sans-serif; }
    h1 { margin: 100px 80px 0; height: 180px; display: flex; flex-direction: column; align-items: center; justify-content: flex-end;
      color: #f8fafc; font-size: 70px; line-height: 1.08; font-weight: 800; text-align: center; letter-spacing: -0.02em; }
    h1 em { display: block; font-style: normal; color: #F7961D; }
    .phone { margin-top: 64px; width: 700px; height: ${Math.round(kept * scale)}px; border-radius: 44px; overflow: hidden;
      border: 3px solid rgba(248, 250, 252, 0.16); background: #000; }
    .phone div { width: 700px; height: 100%; background: url(data:image/png;base64,${screen}) no-repeat;
      background-size: 700px auto; background-position: 0 ${-Math.round(top * scale)}px; }
  </style></head><body><h1><span>${caption}</span></h1><div class="phone"><div></div></div></body></html>`
}

/** A PNG's size, from its IHDR chunk. */
function pngSize(bytes: Buffer): { width: number; height: number } {
  return { width: bytes.readUInt32BE(16), height: bytes.readUInt32BE(20) }
}

mkdirSync(OUT, { recursive: true })
const browser = await chromium.launch()
try {
  const page = await browser.newPage({ viewport: { width: 1080, height: 1920 }, deviceScaleFactor: 1 })
  for (const file of readdirSync(RAW)
    .filter((name) => name.endsWith('.png'))
    .sort()) {
    const key = file.replace(/\.png$/, '')
    const caption = CAPTIONS[key]
    if (!caption) throw new Error(`No caption for ${file}: add it to CAPTIONS.`)
    const bytes = readFileSync(join(RAW, file))
    const { width, height } = pngSize(bytes)
    await page.setContent(html(caption, bytes.toString('base64'), width, height))
    writeFileSync(join(OUT, file), await page.screenshot({ type: 'png' }))
    console.log(`✓ store/screenshots/${file}`)
  }
} finally {
  await browser.close()
}
