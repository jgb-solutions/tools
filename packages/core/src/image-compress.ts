/**
 * Image compression helpers shared by web and mobile: format choice, sizing, names, sizes.
 * The actual re-encoding is platform-specific (canvas on the web, expo-image-manipulator on mobile).
 * Images never leave the device.
 */

export type OutputChoice = 'keep' | 'jpeg' | 'webp' | 'png'
export type OutputFormat = Exclude<OutputChoice, 'keep'>

export const MIME: Record<OutputFormat, string> = { jpeg: 'image/jpeg', webp: 'image/webp', png: 'image/png' }
const EXT: Record<OutputFormat, string> = { jpeg: 'jpg', webp: 'webp', png: 'png' }

export const MAX_FILES = 30
export const MAX_FILE_BYTES = 50 * 1024 * 1024
export const MAX_DIMENSIONS = [0, 3840, 2560, 1920, 1280, 800] as const

/** "Keep format" keeps JPEG/PNG/WebP; anything else (GIF, BMP, AVIF…) becomes WebP. */
export function outputFormatFor(choice: OutputChoice, inputType: string): OutputFormat {
  if (choice !== 'keep') return choice
  if (inputType === 'image/jpeg') return 'jpeg'
  if (inputType === 'image/png') return 'png'
  return 'webp'
}

export function formatFromMime(mime: string): OutputFormat | null {
  return (Object.keys(MIME) as OutputFormat[]).find((f) => MIME[f] === mime) ?? null
}

/** Scale (width, height) down to fit within `max` on the longer side; 0 = no limit. Never upscales. */
export function fitWithin(width: number, height: number, max: number): { width: number; height: number } {
  if (!max || (width <= max && height <= max)) return { width, height }
  const scale = max / Math.max(width, height)
  return { width: Math.max(1, Math.round(width * scale)), height: Math.max(1, Math.round(height * scale)) }
}

/** "holiday photo.HEIC" + webp -> "holiday photo.webp" */
export function outputName(name: string, format: OutputFormat): string {
  const base = name.replace(/\.[^./\\]+$/, '') || 'image'
  return `${base}.${EXT[format]}`
}

/** Unique names for a ZIP: "a.jpg", "a (2).jpg", … */
export function uniqueNames(names: string[]): string[] {
  const seen = new Map<string, number>()
  return names.map((n) => {
    const count = (seen.get(n) ?? 0) + 1
    seen.set(n, count)
    if (count === 1) return n
    const dot = n.lastIndexOf('.')
    return dot > 0 ? `${n.slice(0, dot)} (${count})${n.slice(dot)}` : `${n} (${count})`
  })
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(bytes < 10 * 1024 ? 1 : 0)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(bytes < 10 * 1024 * 1024 ? 2 : 1)} MB`
}

/** "-68%" / "+12%" change from `before` to `after`. */
export function percentChange(before: number, after: number): string {
  if (!before) return '0%'
  const pct = Math.round(((after - before) / before) * 100)
  return pct > 0 ? `+${pct}%` : `${pct}%`
}
