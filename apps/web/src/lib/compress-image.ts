import { formatFromMime, fitWithin, MIME, type OutputFormat } from '@jgb/core/image-compress'

export type Compressed = { blob: Blob; format: OutputFormat; width: number; height: number; unsupported: boolean }

/**
 * Decode, optionally resize, and re-encode an image in the browser. Re-encoding drops metadata
 * (EXIF, GPS location, camera details). `unsupported` = the browser couldn't write the requested
 * format and fell back to PNG (older Safari with WebP).
 */
export async function compressImage(
  file: Blob,
  opts: { format: OutputFormat; quality: number; maxDimension: number },
): Promise<Compressed> {
  const bitmap = await createImageBitmap(file, { imageOrientation: 'from-image' })
  try {
    const { width, height } = fitWithin(bitmap.width, bitmap.height, opts.maxDimension)
    const canvas = document.createElement('canvas')
    canvas.width = width
    canvas.height = height
    const ctx = canvas.getContext('2d')
    if (!ctx) throw new Error('Canvas is not available.')
    if (opts.format === 'jpeg') {
      // JPEG has no transparency: put transparent areas on white instead of black.
      ctx.fillStyle = '#ffffff'
      ctx.fillRect(0, 0, width, height)
    }
    ctx.imageSmoothingQuality = 'high'
    ctx.drawImage(bitmap, 0, 0, width, height)
    const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, MIME[opts.format], opts.quality / 100))
    if (!blob) throw new Error('Could not encode the image.')
    const actual = formatFromMime(blob.type) ?? 'png'
    return { blob, format: actual, width, height, unsupported: actual !== opts.format }
  } finally {
    bitmap.close()
  }
}
