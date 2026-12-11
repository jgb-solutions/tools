import { expect, test } from 'bun:test'
import { readFileSync, statSync } from 'node:fs'

// The progress bar divides by this size: keep it in step with the installed harper.js.
test('HARPER_WASM_BYTES matches the .wasm file', () => {
  const source = readFileSync(new URL('./start-worker.ts', import.meta.url), 'utf8')
  const declared = Number(/HARPER_WASM_BYTES = ([\d_]+)/.exec(source)?.[1].replaceAll('_', ''))
  const wasm = new URL('../../../../../node_modules/harper.js/dist/harper_wasm_bg.wasm', import.meta.url)
  expect(declared).toBe(statSync(wasm).size)
})
