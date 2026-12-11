/**
 * Generate the social share images (Open Graph / Twitter), 1200×630 JPEG, into public/og/:
 *   home.jpg and one <tool slug>.jpg per tool in src/tools.ts.
 * JPEG keeps each file well under WhatsApp's ~300 KB limit for link-preview images.
 *
 *   bun run og:images
 *
 * Re-run after adding a tool or changing a tool's name/tagline. The images are committed, so
 * builds and deploys don't need a browser.
 */
import { chromium } from '@playwright/test'
import { mkdirSync, statSync } from 'node:fs'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { logoSvg } from '@jgb/core/brand'
import { SITE } from '../src/site'
import { toolById, TOOLS, type Tool } from '../src/tools'

const OUT_DIR = 'public/og'
const WIDTH = 1200
const HEIGHT = 630

/** Icon tile gradients — the same colors each tool uses on the site. */

const escapeHtml = (s: string) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!)
const icon = (tool: Tool, size: number) => renderToStaticMarkup(createElement(tool.icon, { size, color: '#ffffff' }))
const gradient = (id: Tool['id']) => `linear-gradient(135deg, ${toolById(id).colors.gradient.join(', ')})`
const domain = new URL(SITE.url).host
/** The Tools logo (orange wrench, white TOOLS) at a given height. */
const logo = (height: number) => logoSvg('horizontal').replace('<svg', `<svg style="height:${height}px;width:auto;display:block"`)

function page(body: string, glow: string) {
  return `<!doctype html><html><head><meta charset="utf-8">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link href="https://fonts.googleapis.com/css2?family=Inter:wght@500;700;900&display=block" rel="stylesheet">
<style>
  * { box-sizing: border-box; margin: 0; }
  body { width: ${WIDTH}px; height: ${HEIGHT}px; overflow: hidden; font-family: Inter, system-ui, sans-serif; color: #fff;
         background: radial-gradient(circle at 85% 20%, ${glow}55, transparent 45%), radial-gradient(circle at 10% 110%, ${glow}33, transparent 40%), #020617; }
  .frame { position: absolute; inset: 0; padding: 72px 80px; display: flex; flex-direction: column; }
  .brand { display: flex; align-items: center; gap: 14px; font-size: 30px; font-weight: 700; color: #e2e8f0; }
  .tile { width: 168px; height: 168px; border-radius: 44px; display: flex; align-items: center; justify-content: center;
          box-shadow: 0 30px 80px -20px ${glow}aa; border: 3px solid rgba(255,255,255,0.15); }
  .footer { margin-top: auto; display: flex; justify-content: space-between; align-items: center; font-size: 26px; color: #cbd5e1; font-weight: 500; }
  .pill { padding: 12px 22px; border-radius: 999px; background: rgba(255,255,255,0.08); border: 1px solid rgba(255,255,255,0.15); color: #f8fafc; font-weight: 700; }
</style></head><body><div class="frame">${body}</div></body></html>`
}

function toolCard(tool: Tool) {
  const main = tool.colors.gradient[0]
  return page(
    `<div class="brand">${logo(56)}</div>
     <div style="display:flex;align-items:center;gap:56px;margin-top:64px;">
       <div class="tile" style="background:${gradient(tool.id)}">${icon(tool, 92)}</div>
       <div style="flex:1;min-width:0">
         <div style="font-size:34px;font-weight:700;color:${main};margin-bottom:14px">${escapeHtml(tool.name)}</div>
         <div style="font-size:64px;line-height:1.05;font-weight:900;letter-spacing:-0.02em">${escapeHtml(tool.ogTagline)}</div>
       </div>
     </div>
     <div class="footer"><span>Free · Private · No sign-up required</span><span class="pill">${escapeHtml(domain)}${escapeHtml(tool.path)}</span></div>`,
    main,
  )
}

function homeCard() {
  // One row of square tiles across the 1040px content width, smaller as tools are added, so the row
  // never squeezes or runs into the footer.
  const gap = 18
  const size = Math.min(112, Math.floor((WIDTH - 160 - gap * (TOOLS.length - 1)) / TOOLS.length))
  const tiles = TOOLS.map(
    (t) =>
      `<div class="tile" style="width:${size}px;height:${size}px;flex-shrink:0;border-radius:${Math.round(size * 0.27)}px;background:${gradient(t.id)}">${icon(t, Math.round(size / 2))}</div>`,
  ).join('')
  return page(
    `<div class="brand">${logo(64)}</div>
     <div style="margin-top:48px;font-size:92px;line-height:0.98;font-weight:900;letter-spacing:-0.03em">Simple tools<br>
       <span style="background:linear-gradient(90deg,#d8b4fe,#f472b6,#d8b4fe);-webkit-background-clip:text;color:transparent">that just work</span></div>
     <div style="display:flex;gap:${gap}px;margin-top:36px">${tiles}</div>
     <div class="footer"><span>Free · No sign-up · Ad-supported</span><span class="pill">${escapeHtml(domain)}</span></div>`,
    '#a855f7',
  )
}

mkdirSync(OUT_DIR, { recursive: true })
const browser = await chromium.launch()
const tab = await browser.newPage({ viewport: { width: WIDTH, height: HEIGHT }, deviceScaleFactor: 1 })

const cards = [{ name: 'home', html: homeCard() }, ...TOOLS.map((t) => ({ name: t.slug, html: toolCard(t) }))]
for (const card of cards) {
  await tab.setContent(card.html, { waitUntil: 'networkidle' })
  await tab.evaluate(() => document.fonts.ready)
  const path = `${OUT_DIR}/${card.name}.jpg`
  await tab.screenshot({ path, type: 'jpeg', quality: 90 })
  console.log(`✓ ${path} (${Math.round(statSync(path).size / 1024)} KB)`)
}
await browser.close()
