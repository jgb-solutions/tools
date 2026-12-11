import { File, Paths } from 'expo-file-system'
import * as Sharing from 'expo-sharing'

/**
 * Open the system share sheet for a local file. On iOS it includes "Save Image" / "Save to Files";
 * on Android, "Save to device" and every app that accepts the file.
 */
export async function shareFile(uri: string, opts: { mimeType?: string; title?: string; uti?: string } = {}) {
  if (!(await Sharing.isAvailableAsync())) throw new Error('Sharing is not available on this device.')
  await Sharing.shareAsync(uri, { mimeType: opts.mimeType, dialogTitle: opts.title, UTI: opts.uti })
}

/** Download a remote file into the cache (overwriting) and return it. */
export async function downloadToCache(url: string, name: string): Promise<File> {
  const target = new File(Paths.cache, name)
  if (target.exists) target.delete()
  return File.downloadFileAsync(url, target, { idempotent: true })
}

/**
 * Write bytes to a cache file (overwriting) and return it once the bytes are on disk. Since SDK 58
 * `File.write` is async: awaiting it means the share sheet never opens a half-written file.
 */
export async function writeCacheFile(name: string, bytes: Uint8Array): Promise<File> {
  const file = new File(Paths.cache, name)
  if (file.exists) file.delete()
  file.create()
  await file.write(bytes)
  return file
}
