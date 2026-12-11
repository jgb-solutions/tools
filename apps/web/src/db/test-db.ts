import { createClient } from '@libsql/client'
import { drizzle } from 'drizzle-orm/libsql'
import { readdirSync, readFileSync } from 'node:fs'
import type { Db } from '@/db'
import * as schema from '@/db/schema'

/**
 * Tests only: a fresh in-memory SQLite database (libSQL) migrated with the same SQL files as D1,
 * so queries run with real SQLite semantics (upserts, returning, excluded.*).
 */
export async function createTestDb(): Promise<Db> {
  const client = createClient({ url: ':memory:' })
  const migrations = readdirSync('drizzle')
    .filter((f) => f.endsWith('.sql'))
    .sort()
  for (const file of migrations) {
    for (const statement of readFileSync(`drizzle/${file}`, 'utf8').split('--> statement-breakpoint')) {
      if (statement.trim()) await client.execute(statement)
    }
  }
  return drizzle(client, { schema })
}
