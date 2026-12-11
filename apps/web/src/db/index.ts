import { env } from 'cloudflare:workers'
import type { BaseSQLiteDatabase } from 'drizzle-orm/sqlite-core'
import { drizzle } from 'drizzle-orm/d1'
import * as schema from './schema'

/**
 * A database with our schema, whatever the SQLite driver: D1 in the Worker, an in-memory libSQL
 * database in unit tests. Services take this type.
 */
export type Db = BaseSQLiteDatabase<'async', unknown, typeof schema>

/**
 * One Drizzle handle per database binding, so prepared statements (./prepared.ts) are built once
 * per Worker instance instead of once per request. Keyed by the binding, not module state, so a
 * new binding (another test server, a reloaded dev Worker) gets its own handle.
 */
const handles = new WeakMap<D1Database, Db>()

/**
 * Server-only database handle: Cloudflare D1 through the `DB` binding (wrangler.jsonc). In `vite
 * dev`, `vite preview` and the E2E tests it's a local SQLite file under .wrangler/.
 *
 * D1 runs one query at a time per database: keep hot paths to a few indexed queries, batch writes
 * with `db.batch()`, and never write a row per page view.
 */
export async function getDb(): Promise<Db> {
  let db = handles.get(env.DB)
  if (!db) {
    db = drizzle(env.DB, { schema })
    handles.set(env.DB, db)
  }
  return db
}

export { schema }
