/**
 * Starts the proofreader's Web Worker. Browser-only (loaded through createClientOnlyFn in
 * proofreader.ts), so neither the worker nor the .wasm ever reaches the server build.
 */
// `?url`: Vite copies the .wasm into /assets with a content hash, served from our own origin and
// cached for a year; it's downloaded only when someone starts using the proofreader.
import wasmUrl from 'harper-wasm/harper_wasm_bg.wasm?url'

/** The .wasm's size in bytes, for the progress bar (checked against the file by a unit test). */
export const HARPER_WASM_BYTES = 20_624_501

export function startWorker() {
  const worker = new Worker(new URL('./proofreader.worker.ts', import.meta.url), { type: 'module', name: 'proofreader' })
  return { worker, wasmUrl, wasmBytes: HARPER_WASM_BYTES }
}
