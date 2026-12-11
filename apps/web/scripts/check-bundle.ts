/**
 * Bundle budget: after `bun run build`, adds up the gzipped JavaScript each prerendered page loads
 * (every /assets/*.js its HTML references) and fails when a page, or the shared entry, goes over
 * its budget. Every language counts: /fr/… and /es/… pages (in their own folders) load their
 * catalog on top, and get the same budgets as the English page. Raise a budget only on purpose, in the same change that needs it.
 *   bun run check:bundle
 */
import { readdirSync, readFileSync } from 'node:fs'
import { gzipSync } from 'node:zlib'
import { stripSiteLocale } from '@jgb/core/site-locales'

// Node APIs (which Bun runs) rather than Bun.*: this project keeps Bun's runtime types out, so
// they can't slip into code that runs on Workers.
const DIST = new URL('../dist/client/', import.meta.url).pathname

/**
 * Gzipped KB. Set a little above today's sizes (2026-11-11), so growth is a decision.
 * Entry raised 100 → 150 on 2026-12-04 for vite 8.4.1: its chunking merges always-loaded chunks
 * into the entry (87.2 → 141.7 KB) while every page loads less in total (e.g. / 147.9 → 146.5 KB,
 * /qr 165.7 → 164.2 KB). The per-page budgets are what visitors feel; they didn't move.
 */
// entry 150 → 151 KB (2026-12-09): seroval 1.8 (TanStack's serializer, latest; 1.7.7 had no advisories) added 0.5 KB
// to the entry chunk. Kept the latest version instead of pinning the old one (always up to date).
const BUDGET_KB = { page: 180, heaviestPage: { path: '/text', kb: 235 }, entry: 151 }

const sizeCache = new Map<string, number>()
function assetKb(path: string) {
  if (!sizeCache.has(path)) sizeCache.set(path, gzipSync(readFileSync(`${DIST}${path.slice(1)}`)).length / 1024)
  return sizeCache.get(path)!
}

const pages = (readdirSync(DIST, { recursive: true }) as string[]).filter((f) => f.endsWith('.html') && !f.startsWith('assets/'))
if (pages.length === 0) throw new Error(`No prerendered pages in ${DIST}: run the build first.`)

const failures: string[] = []
const rows: [string, number][] = []
for (const file of pages.sort()) {
  const path = `/${file.replace(/(^|\/)index\.html$/, '').replace(/\.html$/, '')}`
  const html = readFileSync(`${DIST}${file}`, 'utf8')
  const scripts = [...new Set(html.match(/\/assets\/[\w.-]+\.js/g) ?? [])]
  let kb = 0
  for (const s of scripts) kb += assetKb(s)
  rows.push([path, kb])
  const limit = stripSiteLocale(path) === BUDGET_KB.heaviestPage.path ? BUDGET_KB.heaviestPage.kb : BUDGET_KB.page
  if (kb > limit) failures.push(`${path}: ${kb.toFixed(1)} KB > ${limit} KB`)
}

const entry = readdirSync(`${DIST}assets`)
  .filter((f) => /^index-.*\.js$/.test(f))
  .map((f) => `assets/${f}`)
for (const e of entry) {
  const kb = assetKb(`/${e}`)
  rows.push([`entry ${e}`, kb])
  if (kb > BUDGET_KB.entry) failures.push(`${e}: ${kb.toFixed(1)} KB > ${BUDGET_KB.entry} KB`)
}

for (const [name, kb] of rows) console.log(`${kb.toFixed(1).padStart(7)} KB  ${name}`)
if (failures.length) {
  console.error(`\nOver the bundle budget (gzipped JS):\n${failures.join('\n')}`)
  process.exit(1)
}
console.log('\nAll pages within the bundle budget.')
