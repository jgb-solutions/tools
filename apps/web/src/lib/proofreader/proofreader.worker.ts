/**
 * The proofreader's Web Worker: downloads the checker (Harper, compiled to WebAssembly) from our own
 * /assets, reporting progress, then checks text on the device. The page never loads the engine and
 * stays responsive while a long text is checked. Nothing is sent anywhere.
 */
import { createBinaryModuleFromUrl, Dialect, type Lint, LocalLinter, SuggestionKind } from 'harper.js'
import { type DialectId, groupOf, matchCase, type ProofIssue, type ProofSuggestion, uniqueSuggestions } from '@jgb/core/proofread'
import type { FromWorker, ToWorker } from './protocol'

const DIALECT: Record<DialectId, Dialect> = {
  american: Dialect.American,
  british: Dialect.British,
  australian: Dialect.Australian,
  canadian: Dialect.Canadian,
  indian: Dialect.Indian,
}

const SUGGESTION_KIND: Record<SuggestionKind, ProofSuggestion['kind']> = {
  [SuggestionKind.Replace]: 'replace',
  [SuggestionKind.Remove]: 'remove',
  [SuggestionKind.InsertAfter]: 'insert-after',
}

const post = (message: FromWorker) => self.postMessage(message)

let linter: Promise<LocalLinter> | null = null

/** Downloads the .wasm with progress, then hands Harper a blob: URL of the bytes (no second download). */
async function load(wasmUrl: string, wasmBytes: number, dialect: DialectId): Promise<LocalLinter> {
  const response = await fetch(wasmUrl)
  if (!response.ok || !response.body) throw new Error(`Could not download the checker (${response.status})`)
  const reader = response.body.getReader()
  const chunks: Uint8Array<ArrayBuffer>[] = []
  let received = 0
  for (;;) {
    const { done, value } = await reader.read()
    if (done) break
    chunks.push(value)
    received += value.byteLength
    // Bytes after decompression, against the .wasm's real size (the transfer itself is compressed).
    post({ type: 'progress', fraction: Math.min(received / wasmBytes, 1) })
  }
  const blobUrl = URL.createObjectURL(new Blob(chunks, { type: 'application/wasm' }))
  try {
    const local = new LocalLinter({ binary: createBinaryModuleFromUrl(blobUrl, 'full'), dialect: DIALECT[dialect] })
    await local.setup()
    return local
  } finally {
    URL.revokeObjectURL(blobUrl)
  }
}

/** Harper's lints (WebAssembly objects) as plain data, freeing them as we go. */
function toIssues(text: string, lints: Lint[]): ProofIssue[] {
  const issues: ProofIssue[] = []
  for (const lint of lints) {
    const span = lint.span()
    const kind = lint.lint_kind()
    const problem = lint.get_problem_text()
    const suggestions = lint.suggestions().map((s) => {
      const out: ProofSuggestion = { kind: SUGGESTION_KIND[s.kind()], text: matchCase(problem, s.get_replacement_text()) }
      s.free()
      return out
    })
    const issue: ProofIssue = {
      start: span.start,
      end: span.end,
      kind,
      group: groupOf(kind),
      message: lint.message(),
      problem,
      suggestions: uniqueSuggestions(suggestions),
    }
    span.free()
    lint.free()
    // Offsets are JavaScript string offsets; skip anything that doesn't line up rather than
    // underline (or replace) the wrong characters.
    if (issue.start >= 0 && issue.end <= text.length && text.slice(issue.start, issue.end) === issue.problem) issues.push(issue)
  }
  return issues.sort((a, b) => a.start - b.start || a.end - b.end)
}

async function handle(message: ToWorker) {
  try {
    if (message.type === 'init') {
      linter ??= load(message.wasmUrl, message.wasmBytes, message.dialect)
      linter.catch(() => (linter = null))
      await linter
      post({ type: 'ready' })
    } else if (message.type === 'dialect') {
      await (await linter)?.setDialect(DIALECT[message.dialect])
    } else if (message.type === 'lint') {
      if (!linter) throw new Error('The checker is not loaded')
      const lints = await (await linter).lint(message.text, { language: 'plaintext' })
      post({ type: 'result', id: message.id, issues: toIssues(message.text, lints) })
    }
  } catch (error) {
    post({
      type: 'error',
      id: message.type === 'lint' ? message.id : undefined,
      message: error instanceof Error ? error.message : String(error),
    })
  }
}

// One message at a time, in order, so a dialect change always applies to the checks sent after it.
let queue = Promise.resolve()
self.addEventListener('message', (event: MessageEvent<ToWorker>) => {
  queue = queue.then(() => handle(event.data))
})
