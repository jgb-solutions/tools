/**
 * Safe localStorage JSON helpers. Storage can be unavailable (private mode, blocked cookies,
 * server rendering) — reads then return the fallback and writes are skipped, never throwing.
 */
export function readLocal<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key)
    return raw === null ? fallback : (JSON.parse(raw) as T)
  } catch {
    return fallback
  }
}

export function writeLocal(key: string, value: unknown) {
  try {
    localStorage.setItem(key, JSON.stringify(value))
  } catch {
    // Storage unavailable — these values are conveniences only.
  }
}
