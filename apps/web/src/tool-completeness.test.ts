import { guideFor } from '@jgb/core/tool-guides'
import { TOOL_USE_EVENTS } from '@jgb/core/usage-events'
import { existsSync, statSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'bun:test'
import { TOOL_COLORS } from './components/admin/palette'
import { TOOLS } from './tools'

/**
 * Every tool must ship complete and branded, so nothing goes live half-finished. If this fails
 * after adding a tool, follow "Adding a tool" in apps/web/README.md (and CLAUDE.md).
 */
const root = join(import.meta.dirname, '..')

describe.each(TOOLS.map((t) => [t.name, t] as const))('%s', (_, tool) => {
  it('has its branded share image (run `bun run og:images`)', () => {
    const file = join(root, 'public/og', `${tool.slug}.jpg`)
    expect(existsSync(file), `public/og/${tool.slug}.jpg is missing`).toBe(true)
    // WhatsApp skips link-preview images over ~300 KB.
    expect(statSync(file).size).toBeLessThan(300 * 1024)
  })

  it('has search and share copy', () => {
    for (const field of ['seoTitle', 'seoDescription', 'ogTagline', 'description'] as const) expect(tool[field].trim()).not.toBe('')
    // "<keywords>: Free, No Sign-up | Tools", under 60 characters in all.
    expect(tool.seoTitle).toEndWith(': Free, No Sign-up')
    expect(`${tool.seoTitle} | Tools`.length).toBeLessThan(60)
  })

  it('has a page, a how-to guide for web and app, usage events and an admin color', () => {
    expect(existsSync(join(root, 'src/routes', `${tool.path}.tsx`)), `src/routes${tool.path}.tsx`).toBe(true)
    expect(guideFor(tool.id, 'web').steps.length).toBeGreaterThanOrEqual(3)
    expect(guideFor(tool.id, 'app').steps.length).toBeGreaterThanOrEqual(3)
    expect(TOOL_USE_EVENTS[tool.id]?.length).toBeGreaterThan(0)
    expect(TOOL_COLORS[tool.id], `TOOL_COLORS['${tool.id}'] in src/components/admin/palette.ts`).toMatch(/^#[0-9a-f]{6}$/i)
  })
})

it('the site has its logo files (run `bun run brand:assets`)', () => {
  for (const f of [
    'favicon.svg',
    'favicon.ico',
    'apple-touch-icon.png',
    'icon-192.png',
    'icon-512.png',
    'icon-maskable-512.png',
    'og/home.jpg',
  ]) {
    expect(existsSync(join(root, 'public', f)), `public/${f}`).toBe(true)
  }
})
