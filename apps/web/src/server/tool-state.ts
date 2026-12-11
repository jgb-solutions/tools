import { and, eq, sql } from 'drizzle-orm'
import { getDb, schema, type Db } from '@/db'
import { excluded, preparedFor } from '@/db/prepared'

const t = schema.toolState

// Built once per database (src/db/prepared.ts). `value` still goes through the column's JSON
// encoder (it's in values()); `updatedAt` is passed in, as its default would be frozen.
const readState = preparedFor((db: Db) =>
  db
    .select({ value: t.value })
    .from(t)
    .where(and(eq(t.deviceId, sql.placeholder('deviceId')), eq(t.tool, sql.placeholder('tool')), eq(t.key, sql.placeholder('key'))))
    .prepare(),
)
const writeState = preparedFor((db: Db) =>
  db
    .insert(t)
    .values({
      deviceId: sql.placeholder('deviceId'),
      tool: sql.placeholder('tool'),
      key: sql.placeholder('key'),
      value: sql.placeholder('value'),
      updatedAt: sql.placeholder('now'),
    })
    .onConflictDoUpdate({ target: [t.deviceId, t.tool, t.key], set: { value: excluded(t.value), updatedAt: excluded(t.updatedAt) } })
    .prepare(),
)

/**
 * Generic per-device, per-tool key/value storage (`tool_state` table) for tools that keep small
 * server-side state without a table of their own — e.g. the YouTube tool's recent videos.
 * Server-only: call from server-function handlers with the device id from ./device.
 */
export async function readToolState(deviceId: string, tool: string, key: string): Promise<unknown> {
  const row = await readState(await getDb()).get({ deviceId, tool, key })
  return row?.value ?? null
}

export async function writeToolState(deviceId: string, tool: string, key: string, value: unknown) {
  await writeState(await getDb()).run({ deviceId, tool, key, value, now: new Date() })
}
