import { describe, expect, it } from 'bun:test'
import { extractYouTubeId, thumbUrl } from './youtube'

const ID = 'dQw4w9WgXcQ'

describe('extractYouTubeId', () => {
  it.each([
    ID,
    `https://www.youtube.com/watch?v=${ID}`,
    `https://www.youtube.com/watch?v=${ID}&t=42s&list=PL123`,
    `https://www.youtube.com/watch?feature=share&v=${ID}`,
    `youtube.com/watch?v=${ID}`,
    `https://m.youtube.com/watch?v=${ID}`,
    `https://music.youtube.com/watch?v=${ID}`,
    `https://youtu.be/${ID}`,
    `https://youtu.be/${ID}?si=abc123`,
    `https://www.youtube.com/shorts/${ID}`,
    `https://www.youtube.com/embed/${ID}?autoplay=1`,
    `https://www.youtube-nocookie.com/embed/${ID}`,
    `https://www.youtube.com/live/${ID}?feature=shared`,
    `https://www.youtube.com/v/${ID}`,
    `  https://youtu.be/${ID}  `,
  ])('finds the id in %s', (input) => {
    expect(extractYouTubeId(input)).toBe(ID)
  })

  it.each([
    '',
    'hello',
    'dQw4w9WgXc', // 10 chars
    'https://www.youtube.com/',
    'https://www.youtube.com/@RickAstleyYT',
    'https://www.youtube.com/watch?v=short',
    `https://evil.example/watch?v=${ID}`,
    `https://youtube.com.evil.example/watch?v=${ID}`,
    'https://vimeo.com/123456',
  ])('rejects %s', (input) => {
    expect(extractYouTubeId(input)).toBeNull()
  })
})

describe('thumbUrl', () => {
  it('builds the i.ytimg.com URL', () => {
    expect(thumbUrl(ID, 'hqdefault')).toBe(`https://i.ytimg.com/vi/${ID}/hqdefault.jpg`)
  })
})
