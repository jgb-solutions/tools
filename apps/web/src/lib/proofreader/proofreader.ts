/**
 * The website's proofreader: a `Linter` (from @jgb/core/proofread) backed by a Web Worker that runs
 * the checker on the device. Starting it downloads the checker once (progress reported), and only
 * in the browser: the server build never includes the worker or its .wasm.
 */
import { createClientOnlyFn } from '@tanstack/react-start'
import type { DialectId, Linter, ProofIssue } from '@jgb/core/proofread'
import type { FromWorker, ToWorker } from './protocol'

// Client-only, so the server build drops the worker and the .wasm (scripts/check-worker-bundle.ts).
const loadStarter = createClientOnlyFn(() => import('./start-worker'))

type Pending = { resolve: (issues: ProofIssue[]) => void; reject: (error: Error) => void }

/** Starts the checker; resolves once it is ready to check text. `onProgress` gets 0…1. */
export async function createProofreader(dialect: DialectId, onProgress: (fraction: number) => void): Promise<Linter> {
  const { startWorker } = await loadStarter()
  const { worker, wasmUrl, wasmBytes } = startWorker()
  const send = (message: ToWorker) => worker.postMessage(message)
  const pending = new Map<number, Pending>()
  let nextId = 0

  const failAll = (error: Error) => {
    for (const p of pending.values()) p.reject(error)
    pending.clear()
  }

  await new Promise<void>((resolve, reject) => {
    worker.onmessage = (event: MessageEvent<FromWorker>) => {
      const message = event.data
      if (message.type === 'progress') onProgress(message.fraction)
      else if (message.type === 'ready') resolve()
      else if (message.type === 'result') {
        pending.get(message.id)?.resolve(message.issues)
        pending.delete(message.id)
      } else if (message.id === undefined) reject(new Error(message.message))
      else {
        pending.get(message.id)?.reject(new Error(message.message))
        pending.delete(message.id)
      }
    }
    worker.onerror = (event) => {
      const error = new Error(event.message || 'The checker stopped')
      reject(error)
      failAll(error)
    }
    send({ type: 'init', wasmUrl, wasmBytes, dialect })
  }).catch((error: unknown) => {
    worker.terminate()
    throw error
  })

  return {
    lint: (text) =>
      new Promise((resolve, reject) => {
        const id = ++nextId
        pending.set(id, { resolve, reject })
        send({ type: 'lint', id, text })
      }),
    setDialect: async (next) => send({ type: 'dialect', dialect: next }),
    dispose: () => {
      worker.terminate()
      failAll(new Error('The checker was closed'))
    },
  }
}
