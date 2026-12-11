import { describe, expect, it } from 'bun:test'
import {
  detectThumbnailTarget,
  isThumbnailImageHost,
  thumbnailFileName,
  thumbnailPageLink,
  thumbnailSiteForImageHost,
} from './thumbnail-sites'

describe('detectThumbnailTarget', () => {
  it.each([
    // YouTube keeps exactly the links it accepted before (see youtube.test.ts for the full list).
    ['https://www.youtube.com/watch?v=dQw4w9WgXcQ', { site: 'youtube', id: 'dQw4w9WgXcQ' }],
    ['https://youtu.be/dQw4w9WgXcQ?si=abc', { site: 'youtube', id: 'dQw4w9WgXcQ' }],
    ['https://www.youtube.com/shorts/dQw4w9WgXcQ', { site: 'youtube', id: 'dQw4w9WgXcQ' }],
    ['dQw4w9WgXcQ', { site: 'youtube', id: 'dQw4w9WgXcQ' }],
    ['https://vimeo.com/76979871', { site: 'vimeo', id: '76979871', hash: null }],
    ['https://vimeo.com/76979871/abc123def4', { site: 'vimeo', id: '76979871', hash: 'abc123def4' }],
    ['https://player.vimeo.com/video/76979871?h=abc123def4', { site: 'vimeo', id: '76979871', hash: 'abc123def4' }],
    ['https://vimeo.com/channels/staffpicks/76979871', { site: 'vimeo', id: '76979871', hash: null }],
    ['https://www.dailymotion.com/video/xc3ozu2', { site: 'dailymotion', id: 'xc3ozu2' }],
    ['https://www.dailymotion.com/video/x7tgad0_some-title', { site: 'dailymotion', id: 'x7tgad0' }],
    ['https://dai.ly/xc3ozu2', { site: 'dailymotion', id: 'xc3ozu2' }],
    ['https://www.dailymotion.com/embed/video/xc3ozu2', { site: 'dailymotion', id: 'xc3ozu2' }],
    ['https://geo.dailymotion.com/player.html?video=xc3ozu2', { site: 'dailymotion', id: 'xc3ozu2' }],
    [
      'https://www.tiktok.com/@scout2015/video/6718335390845095173?lang=en',
      { site: 'tiktok', id: '6718335390845095173', user: '@scout2015', short: false, shortUrl: null },
    ],
    [
      'https://vm.tiktok.com/ZMabc123/',
      { site: 'tiktok', id: 'ZMabc123', user: null, short: true, shortUrl: 'https://vm.tiktok.com/ZMabc123/' },
    ],
    [
      'https://www.tiktok.com/t/ZTabc123/',
      { site: 'tiktok', id: 'ZTabc123', user: null, short: true, shortUrl: 'https://www.tiktok.com/t/ZTabc123/' },
    ],
    ['https://www.pinterest.com/pin/99360735500167749/', { site: 'pinterest', id: '99360735500167749', short: false }],
    ['https://fr.pinterest.com/pin/99360735500167749/', { site: 'pinterest', id: '99360735500167749', short: false }],
    ['https://pinterest.co.uk/pin/99360735500167749/', { site: 'pinterest', id: '99360735500167749', short: false }],
    ['https://pin.it/4abcDEF', { site: 'pinterest', id: '4abcDEF', short: true }],
    ['https://bsky.app/profile/bsky.app/post/3l6oveex3ii2l', { site: 'bluesky', actor: 'bsky.app', rkey: '3l6oveex3ii2l' }],
    ['https://www.loom.com/share/0281766fa2d04bb788eaf19e65135184?sid=1', { site: 'loom', id: '0281766fa2d04bb788eaf19e65135184' }],
    ['https://streamable.com/moo', { site: 'streamable', id: 'moo' }],
    ['https://streamable.com/e/moo', { site: 'streamable', id: 'moo' }],
    ['https://x.com/elonmusk/status/1585341984679469056', { site: 'x', id: '1585341984679469056' }],
    ['https://twitter.com/elonmusk/status/1585341984679469056/photo/1?s=20', { site: 'x', id: '1585341984679469056' }],
    ['https://x.com/i/web/status/1585341984679469056', { site: 'x', id: '1585341984679469056' }],
    ['https://kick.com/xqc/clips/clip_01H811MXG4FBR62FXPE1AXABDH', { site: 'kick', id: 'clip_01H811MXG4FBR62FXPE1AXABDH', channel: 'xqc' }],
    ['https://kick.com/xqc?clip=clip_01H811MXG4FBR62FXPE1AXABDH', { site: 'kick', id: 'clip_01H811MXG4FBR62FXPE1AXABDH', channel: 'xqc' }],
    [
      'https://www.linkedin.com/posts/microsoft_how-to-transform-activity-7120309466125807618-8E0D?utm_source=share',
      { site: 'linkedin', id: '7120309466125807618', kind: 'activity' },
    ],
    [
      'https://www.linkedin.com/feed/update/urn:li:activity:7120309466125807618/',
      { site: 'linkedin', id: '7120309466125807618', kind: 'activity' },
    ],
    [
      'https://www.linkedin.com/embed/feed/update/urn%3Ali%3Ashare%3A7120309466125807618',
      { site: 'linkedin', id: '7120309466125807618', kind: 'share' },
    ],
    ['https://www.instagram.com/p/BsOGulcndj-/', { site: 'instagram', id: 'BsOGulcndj-' }],
    ['https://instagram.com/reel/DXFV3PEiBET/?igsh=abc', { site: 'instagram', id: 'DXFV3PEiBET' }],
    ['https://www.instagram.com/reels/DXFV3PEiBET/', { site: 'instagram', id: 'DXFV3PEiBET' }],
    ['https://www.instagram.com/tv/B_KpIYdJ8nu/', { site: 'instagram', id: 'B_KpIYdJ8nu' }],
    ['https://www.instagram.com/nyledimarco/reel/DXFV3PEiBET/', { site: 'instagram', id: 'DXFV3PEiBET' }],
    ['https://www.facebook.com/facebook/videos/10155278547321729/', { site: 'facebook', id: '10155278547321729' }],
    ['https://m.facebook.com/facebook/videos/some-title/10155278547321729/', { site: 'facebook', id: '10155278547321729' }],
    ['https://www.facebook.com/watch/?v=977703641454654', { site: 'facebook', id: '977703641454654' }],
    ['https://web.facebook.com/watch?v=977703641454654&ref=sharing', { site: 'facebook', id: '977703641454654' }],
    ['https://www.facebook.com/reel/977703641454654', { site: 'facebook', id: '977703641454654' }],
  ])('reads %s', (input, expected) => {
    expect(detectThumbnailTarget(input)).toEqual(expected as never)
  })

  it.each([
    '',
    'hello',
    'https://example.com/watch?v=123',
    'https://www.twitch.tv/videos/123456',
    'https://x.com/user/status/123',
    'https://x.com/elonmusk',
    'https://kick.com/xqc',
    'https://kick.com/xqc/videos/ccc6eadf-b085-439b-8a69-9897830a348d',
    'https://www.linkedin.com/in/someone/',
    'https://www.linkedin.com/feed/update/urn:li:comment:7120309466125807618/',
    'https://x.com.evil.test/a/status/1585341984679469056',
    'https://www.instagram.com/p/abc/',
    'https://www.instagram.com/instagram/',
    'https://www.instagram.com/reels/',
    'https://www.instagram.com/stories/instagram/3123456789012345678/',
    'https://www.instagram.com.evil.test/p/BsOGulcndj-/',
    'https://www.facebook.com/facebook',
    'https://www.facebook.com/facebook/posts/10160393431591729',
    'https://www.facebook.com/photo/?fbid=10160393431521729',
    'https://www.facebook.com/watch/?v=abc',
    'https://www.facebook.com/reel/abc',
    'https://fb.watch/abcdEFgh12/',
    'https://www.facebook.com/share/r/1AbCdEfGhJ/',
    'https://vimeo.com/about',
    'https://www.tiktok.com/@scout2015',
    'https://www.pinterest.com/someone/board/',
    'https://bsky.app/profile/bsky.app',
    'https://www.loom.com/share/not-an-id',
    'https://evil-vimeo.com/76979871',
    'https://vimeo.com.evil.test/76979871',
    'javascript:alert(1)',
  ])('does not support %s', (input) => {
    expect(detectThumbnailTarget(input)).toBeNull()
  })
})

describe('image host allow-list', () => {
  it.each([
    ['i.ytimg.com', 'youtube'],
    ['i.vimeocdn.com', 'vimeo'],
    ['s1.dmcdn.net', 'dailymotion'],
    ['s2.dmcdn.net', 'dailymotion'],
    ['p16-common-sign.tiktokcdn.com', 'tiktok'],
    ['p19-common-sign.tiktokcdn-us.com', 'tiktok'],
    ['i.pinimg.com', 'pinterest'],
    ['cdn.bsky.app', 'bluesky'],
    ['video.bsky.app', 'bluesky'],
    ['cdn.loom.com', 'loom'],
    ['cdn-cf-west.streamable.com', 'streamable'],
    ['pbs.twimg.com', 'x'],
    ['clips.kick.com', 'kick'],
    ['media.licdn.com', 'linkedin'],
    ['scontent-lga3-2.cdninstagram.com', 'instagram'],
    ['scontent.cdninstagram.com', 'instagram'],
    ['scontent-lga3-3.xx.fbcdn.net', 'facebook'],
    ['scontent.xx.fbcdn.net', 'facebook'],
    ['I.YTIMG.COM', 'youtube'],
  ])('allows %s (%s)', (host, site) => {
    expect(isThumbnailImageHost(host)).toBe(true)
    expect(thumbnailSiteForImageHost(host)).toBe(site as never)
  })

  it.each([
    'ytimg.com',
    'i.ytimg.com.evil.test',
    'evil.test',
    'localhost',
    '127.0.0.1',
    '169.254.169.254',
    's3.dmcdn.net',
    'tiktokcdn.com',
    'p16-x.tiktokcdn.com.evil.test',
    'www.youtube.com',
    'bsky.app',
    'cdninstagram.com',
    'scontent-lga3-2.cdninstagram.com.evil.test',
    'evil.cdninstagram.com',
    'fbcdn.net',
    'static.xx.fbcdn.net',
    'scontent-lga3-3.xx.fbcdn.net.evil.test',
    'www.instagram.com',
    'www.facebook.com',
  ])('refuses %s', (host) => {
    expect(isThumbnailImageHost(host)).toBe(false)
  })
})

describe('thumbnailFileName', () => {
  it('names files by site, id and size', () => {
    expect(thumbnailFileName('youtube', 'dQw4w9WgXcQ', 1280, 720)).toBe('youtube-dQw4w9WgXcQ-1280x720.jpg')
    expect(thumbnailFileName('vimeo', '76979871', null, null, 'webp')).toBe('vimeo-76979871.webp')
    expect(thumbnailFileName('tiktok', '../../etc/passwd', null, null)).toBe('tiktok-etcpasswd.jpg')
  })
})

describe('thumbnailPageLink', () => {
  it.each([
    'https://youtu.be/dQw4w9WgXcQ?si=abc',
    'https://vimeo.com/76979871',
    'https://player.vimeo.com/video/76979871?h=abc123def4',
    'https://www.dailymotion.com/video/x7tgad0_some-title',
    'https://www.tiktok.com/@scout2015/video/6718335390845095173?lang=en',
    'https://www.tiktok.com/@scout2015/photo/6718335390845095173',
    'https://vm.tiktok.com/ZMabc123/',
    'https://www.tiktok.com/t/ZTabc123/',
    'https://fr.pinterest.com/pin/99360735500167749/',
    'https://pin.it/4abcDEF',
    'https://bsky.app/profile/bsky.app/post/3l6oveex3ii2l',
    'https://www.loom.com/share/0281766fa2d04bb788eaf19e65135184?sid=1',
    'https://streamable.com/e/moo',
    'https://twitter.com/elonmusk/status/1585341984679469056/photo/1?s=20',
    'https://kick.com/xqc?clip=clip_01H811MXG4FBR62FXPE1AXABDH',
    'https://www.linkedin.com/posts/microsoft_how-to-transform-activity-7120309466125807618-8E0D?utm_source=share',
    'https://www.linkedin.com/embed/feed/update/urn%3Ali%3Ashare%3A7120309466125807618',
    'https://www.instagram.com/nyledimarco/reel/DXFV3PEiBET/?igsh=abc',
    'https://www.facebook.com/reel/977703641454654',
    'https://www.facebook.com/somepage/videos/a-title/977703641454654/',
  ])('rebuilds a link that finds the same post: %s', (input) => {
    const target = detectThumbnailTarget(input)!
    const link = thumbnailPageLink(target)
    expect(link).not.toContain('?si=')
    expect(detectThumbnailTarget(link)).toEqual(target)
  })
})
