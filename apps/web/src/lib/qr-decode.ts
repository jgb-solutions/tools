/**
 * The QR reader's decoder, loaded only when a visitor opens Scan or picks an image. It uses the
 * browser's own BarcodeDetector where there is one (Chrome on Android, macOS and ChromeOS), and
 * otherwise ZXing-C++ compiled to WebAssembly (`barcode-detector`'s ponyfill over `zxing-wasm`),
 * whose code and .wasm are served from our own /assets: no other site is contacted. Everything
 * runs on the device; no image or frame is sent anywhere.
 */

import { createClientOnlyFn } from '@tanstack/react-start'

export type QrDetector = { detect(source: ImageBitmapSource): Promise<{ rawValue: string }[]> }

type DetectorClass = {
  new (options: { formats: string[] }): QrDetector
  getSupportedFormats(): Promise<string[]>
}

// Client-only, so the server build drops the ZXing code: the Worker never decodes a QR code
// (scripts/check-worker-bundle.ts fails CI if ZXing or any .wasm reaches dist/server).
const loadZxing = createClientOnlyFn(() => import('./qr-decode-zxing'))

let detector: Promise<QrDetector> | null = null

export function getQrDetector(): Promise<QrDetector> {
  detector ??= (async () => {
    const Native = (globalThis as { BarcodeDetector?: DetectorClass }).BarcodeDetector
    try {
      if (Native && (await Native.getSupportedFormats()).includes('qr_code')) return new Native({ formats: ['qr_code'] })
    } catch {
      // Some browsers expose BarcodeDetector without a working backend: use ZXing instead.
    }
    const { zxingDetector } = await loadZxing()
    return zxingDetector()
  })()
  // A failed load (offline) can be retried with the next tap.
  detector.catch(() => (detector = null))
  return detector
}

/** Reads the first QR code in an image file, scaled down first so huge photos stay fast. */
export async function decodeImageFile(file: Blob): Promise<string | null> {
  const bitmap = await createImageBitmap(file)
  const MAX = 2048
  const scale = Math.min(1, MAX / Math.max(bitmap.width, bitmap.height))
  let source: ImageBitmap = bitmap
  if (scale < 1) {
    source = await createImageBitmap(bitmap, {
      resizeWidth: Math.round(bitmap.width * scale),
      resizeHeight: Math.round(bitmap.height * scale),
      resizeQuality: 'high',
    })
    bitmap.close()
  }
  try {
    const [found] = await (await getQrDetector()).detect(source)
    return found?.rawValue ?? null
  } finally {
    source.close()
  }
}
