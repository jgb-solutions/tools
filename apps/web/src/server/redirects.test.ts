import { describe, expect, test } from 'bun:test'
import { movedTo } from './redirects'

const at = (path: string) => movedTo(new URL(path, 'https://tools.jgb.solutions'))

describe('movedTo', () => {
  test('the YouTube Thumbnail Downloader moved to /thumbnail/youtube, in every language', () => {
    expect(at('/youtube-thumbnail')).toBe('https://tools.jgb.solutions/thumbnail/youtube')
    expect(at('/youtube-thumbnail/')).toBe('https://tools.jgb.solutions/thumbnail/youtube')
    expect(at('/fr/youtube-thumbnail')).toBe('https://tools.jgb.solutions/fr/thumbnail/youtube')
    expect(at('/es/youtube-thumbnail')).toBe('https://tools.jgb.solutions/es/thumbnail/youtube')
  })

  test('keeps the query string (a shared ?v= link)', () => {
    expect(at('/youtube-thumbnail?v=aqz-KE-bpKQ')).toBe('https://tools.jgb.solutions/thumbnail/youtube?v=aqz-KE-bpKQ')
  })

  test('leaves every other address alone', () => {
    for (const path of ['/', '/thumbnail', '/thumbnail/youtube', '/de/youtube-thumbnail', '/youtube-thumbnail/x', '/ht/youtube-thumbnail'])
      expect(at(path)).toBeNull()
  })
})
