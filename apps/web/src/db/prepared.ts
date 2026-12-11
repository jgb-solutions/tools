import { sql } from 'drizzle-orm'
import type { AnySQLiteColumn } from 'drizzle-orm/sqlite-core'

/**
 * Drizzle prepared statements, built once per database handle. Each database (the
 * Worker's D1 handle from getDb(), or a unit test's in-memory copy) gets its own statements, kept
 * until that database is dropped.
 *
 *   const deviceUpsert = preparedFor((db: Db) => db.insert(…).values({ id: sql.placeholder('id') }).prepare())
 *   await deviceUpsert(await getDb()).run({ id })
 *
 * On D1 this saves Drizzle building the query (and its SQL text) on every call, which is Worker CPU
 * on every request. Rules, because a prepared statement is frozen when it is built:
 *
 * - Only queries whose shape never changes. Optional filters or a varying list of ids stay ordinary.
 * - Every value that varies is a `sql.placeholder('name')`, including the ones a column would
 *   default: `$defaultFn` (today's day, `created_at`, `checked_at`…) runs once, at build time, so a
 *   prepared insert must pass those columns itself.
 * - Placeholders in `values()` go through the column's encoder (pass a Date to a
 *   timestamp column). Placeholders in a `where` or in raw `sql` don't: pass the stored form there
 *   (milliseconds for a timestamp, `date.getTime()`). The same goes for a timestamp that may be
 *   null (the encoder can't take null) and for `set()` in an update: write ``sql`${placeholder}` ``.
 */
export function preparedFor<Database extends object, Statement>(
  build: (database: Database) => Statement,
): (database: Database) => Statement {
  const statements = new WeakMap<Database, Statement>()
  return (database) => {
    const known = statements.get(database)
    if (known !== undefined) return known
    const statement = build(database)
    statements.set(database, statement)
    return statement
  }
}

/**
 * In an upsert's `set`, the value the insert tried to write (SQLite's `excluded.<column>`), so a
 * prepared upsert needs each value once, in `values()`. Drizzle's types don't allow placeholders
 * in `set` anyway.
 */
export const excluded = (column: AnySQLiteColumn) => sql`excluded.${sql.identifier(column.name)}`
