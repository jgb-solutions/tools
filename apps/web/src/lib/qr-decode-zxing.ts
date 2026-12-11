import { BarcodeDetector, prepareZXingModule } from 'barcode-detector/ponyfill'
// `?url`: Vite copies the .wasm into /assets with a content hash, served from our own origin with
// a year-long cache. Without this override the library would fetch it from a CDN, which our CSP and
// privacy rules don't allow.
import wasmUrl from 'zxing-wasm/reader/zxing_reader.wasm?url'
import type { QrDetector } from './qr-decode'

/** ZXing-C++ in WebAssembly, for browsers without a native BarcodeDetector. */
export async function zxingDetector(): Promise<QrDetector> {
  await prepareZXingModule({
    overrides: { locateFile: (path: string, prefix: string) => (path.endsWith('.wasm') ? wasmUrl : prefix + path) },
    fireImmediately: true,
  })
  return new BarcodeDetector({ formats: ['qr_code'] })
}
