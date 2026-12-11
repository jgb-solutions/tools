import { describe, expect, it } from 'bun:test'
import { fitWithin, formatBytes, outputFormatFor, outputName, percentChange, uniqueNames } from './image-compress'

describe('outputFormatFor', () => {
  it('keeps JPEG/PNG/WebP and converts the rest to WebP', () => {
    expect(outputFormatFor('keep', 'image/jpeg')).toBe('jpeg')
    expect(outputFormatFor('keep', 'image/png')).toBe('png')
    expect(outputFormatFor('keep', 'image/webp')).toBe('webp')
    expect(outputFormatFor('keep', 'image/gif')).toBe('webp')
    expect(outputFormatFor('jpeg', 'image/png')).toBe('jpeg')
  })
})

describe('fitWithin', () => {
  it('scales the longer side down and never upscales', () => {
    expect(fitWithin(4000, 3000, 1920)).toEqual({ width: 1920, height: 1440 })
    expect(fitWithin(1000, 3000, 1500)).toEqual({ width: 500, height: 1500 })
    expect(fitWithin(800, 600, 1920)).toEqual({ width: 800, height: 600 })
    expect(fitWithin(4000, 3000, 0)).toEqual({ width: 4000, height: 3000 })
  })
})

describe('names', () => {
  it('swaps the extension', () => {
    expect(outputName('holiday photo.HEIC', 'webp')).toBe('holiday photo.webp')
    expect(outputName('scan', 'jpeg')).toBe('scan.jpg')
    expect(outputName('.png', 'png')).toBe('image.png')
  })

  it('de-duplicates names for the ZIP', () => {
    expect(uniqueNames(['a.jpg', 'b.jpg', 'a.jpg', 'a.jpg', 'c'])).toEqual(['a.jpg', 'b.jpg', 'a (2).jpg', 'a (3).jpg', 'c'])
  })
})

describe('formatting', () => {
  it('formats sizes and changes', () => {
    expect(formatBytes(512)).toBe('512 B')
    expect(formatBytes(2048)).toBe('2.0 KB')
    expect(formatBytes(300 * 1024)).toBe('300 KB')
    expect(formatBytes(3.5 * 1024 * 1024)).toBe('3.50 MB')
    expect(percentChange(1000, 320)).toBe('-68%')
    expect(percentChange(1000, 1120)).toBe('+12%')
  })
})
