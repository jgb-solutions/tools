import type { DialectId, ProofIssue } from '@jgb/core/proofread'

/** Messages from the page to the proofreader's Web Worker. */
export type ToWorker =
  | { type: 'init'; wasmUrl: string; wasmBytes: number; dialect: DialectId }
  | { type: 'dialect'; dialect: DialectId }
  | { type: 'lint'; id: number; text: string }

/** Messages from the Web Worker to the page. Only plain data: the text's issues, never the engine. */
export type FromWorker =
  | { type: 'progress'; fraction: number }
  | { type: 'ready' }
  | { type: 'result'; id: number; issues: ProofIssue[] }
  | { type: 'error'; id?: number; message: string }
