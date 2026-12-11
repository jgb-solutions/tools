import { spawnSync } from 'node:child_process'
import * as z from 'zod'

/**
 * Runs SQL on the D1 database with wrangler: the real one with `--remote`, the local dev one
 * (.wrangler/state) otherwise. For the command-line scripts; the app itself uses the DB binding.
 */
export const target = process.argv.includes('--remote') ? '--remote' : '--local'

const Result = z.array(z.object({ results: z.array(z.record(z.string(), z.unknown())) }))

export function d1(sql: string): Record<string, unknown>[] {
  const run = spawnSync('bunx', ['wrangler', 'd1', 'execute', 'DB', target, '--json', '--command', sql], { encoding: 'utf8' })
  if (run.status !== 0) throw new Error(run.stderr || run.stdout)
  return Result.parse(JSON.parse(run.stdout)).flatMap((r) => r.results)
}

/** A string as an SQL literal. */
export const literal = (value: string) => `'${value.replaceAll("'", "''")}'`
