/**
 * Worker bundle guard: after `bun run build`, fails when the server build (dist/server, what the
 * Worker uploads) holds a .wasm file or code from a browser-only library. The QR decoder (ZXing in
 * WebAssembly) and the proofreader (Harper in WebAssembly) run only in the visitor's browser; on the
 * Worker they would be dead weight in every cold start and count against the script size limit.
 *   bun run check:worker-bundle
 */
import { readdirSync, readFileSync } from 'node:fs'

// Node APIs (which Bun runs) rather than Bun.*, as in check-bundle.ts.
const SERVER = new URL('../dist/server/', import.meta.url).pathname

/** Packages that must stay in the browser bundle, matched against each server chunk's sources. */
const CLIENT_ONLY_PACKAGES = ['zxing-wasm', 'barcode-detector', 'harper.js']

const files = readdirSync(SERVER, { recursive: true, encoding: 'utf8' })
if (!files.some((f) => f.endsWith('.js'))) throw new Error(`No server build in ${SERVER}: run the build first.`)

const failures: string[] = []
for (const file of files) {
  if (file.endsWith('.wasm')) failures.push(`${file}: a .wasm file in the Worker bundle`)
  if (!file.endsWith('.js.map')) continue
  const { sources = [] } = JSON.parse(readFileSync(`${SERVER}${file}`, 'utf8')) as { sources?: string[] }
  for (const pkg of CLIENT_ONLY_PACKAGES) {
    if (sources.some((s) => s.includes(`node_modules/${pkg}/`))) failures.push(`${file.replace(/\.map$/, '')}: includes ${pkg}`)
  }
}

if (failures.length) {
  console.error(`Browser-only code in the Worker bundle (dist/server):\n${failures.join('\n')}`)
  process.exit(1)
}
console.log(`Worker bundle: no .wasm and no ${CLIENT_ONLY_PACKAGES.join(', ')} code.`)
