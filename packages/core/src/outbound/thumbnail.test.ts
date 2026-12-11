import { afterAll, beforeAll, describe, expect, test } from 'bun:test'
import type { ThumbnailResult } from '../api'
import { fetchThumbnailImage, imageSize, lookupThumbnail, MAX_THUMBNAIL_BYTES, ThumbnailImageError, type ThumbnailCache } from './thumbnail'

// Every request goes through a fake fetcher (nothing touches the network). The test-only
// allow-list skips the DNS-based private-address check for the hosts used here.
const HOSTS = [
  'www.youtube.com',
  'i.ytimg.com',
  'vimeo.com',
  'i.vimeocdn.com',
  'api.dailymotion.com',
  's1.dmcdn.net',
  'www.tiktok.com',
  'vm.tiktok.com',
  'p16-common-sign.tiktokcdn.com',
  'www.pinterest.com',
  'pin.it',
  'i.pinimg.com',
  'public.api.bsky.app',
  'video.bsky.app',
  'cdn.bsky.app',
  'www.loom.com',
  'cdn.loom.com',
  'api.streamable.com',
  'cdn-cf-west.streamable.com',
  'cdn.syndication.twimg.com',
  'pbs.twimg.com',
  'kick.com',
  'clips.kick.com',
  'www.linkedin.com',
  'media.licdn.com',
  'www.instagram.com',
  'scontent-lga3-2.cdninstagram.com',
  'www.facebook.com',
  'scontent-lga3-3.xx.fbcdn.net',
  'evil.test',
]
let allowed: string | undefined
beforeAll(() => {
  allowed = process.env.E2E_ALLOWED_HOSTS
  process.env.E2E_ALLOWED_HOSTS = HOSTS.join(',')
})
afterAll(() => {
  if (allowed === undefined) delete process.env.E2E_ALLOWED_HOSTS
  else process.env.E2E_ALLOWED_HOSTS = allowed
})

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } })
const jpeg = (status = 200) => new Response(new Uint8Array([0xff, 0xd8, 0xff, 0xe0]), { status, headers: { 'content-type': 'image/jpeg' } })

type Route = (url: URL, request: Request) => Response | Promise<Response> | undefined
function fake(route: Route) {
  const seen: string[] = []
  const fetcher = async (request: Request) => {
    seen.push(request.url)
    return (await route(new URL(request.url), request)) ?? new Response('not found', { status: 404 })
  }
  return { fetcher, seen }
}

const ok = (r: ThumbnailResult) => {
  if (r.status !== 'ok') throw new Error(`expected ok, got ${JSON.stringify(r)}`)
  return r
}

describe('lookupThumbnail', () => {
  test('YouTube: the same five sizes as before, without the ones the video lacks, and the title', async () => {
    const { fetcher } = fake((url) => {
      if (url.hostname === 'i.ytimg.com') return url.pathname.endsWith('/maxresdefault.jpg') ? jpeg(404) : jpeg()
      if (url.pathname === '/oembed') return json({ title: 'Never Gonna Give You Up', author_name: 'Rick Astley' })
    })
    const r = ok(await lookupThumbnail('https://youtu.be/dQw4w9WgXcQ', { fetcher }))
    expect(r).toMatchObject({ site: 'youtube', id: 'dQw4w9WgXcQ', title: 'Never Gonna Give You Up', author: 'Rick Astley' })
    expect(r.images.map((i) => i.url)).toEqual([
      'https://i.ytimg.com/vi/dQw4w9WgXcQ/sddefault.jpg',
      'https://i.ytimg.com/vi/dQw4w9WgXcQ/hqdefault.jpg',
      'https://i.ytimg.com/vi/dQw4w9WgXcQ/mqdefault.jpg',
      'https://i.ytimg.com/vi/dQw4w9WgXcQ/default.jpg',
    ])
    expect(r.images[0]).toMatchObject({ width: 640, height: 480, label: 'Standard' })
  })

  test('YouTube: keeps the images when the title lookup fails', async () => {
    const { fetcher } = fake((url) => (url.hostname === 'i.ytimg.com' ? jpeg() : new Response('', { status: 500 })))
    const r = ok(await lookupThumbnail('dQw4w9WgXcQ', { fetcher }))
    expect(r.title).toBeNull()
    expect(r.images).toHaveLength(5)
  })

  test('YouTube: a video with no thumbnails is not found', async () => {
    const { fetcher } = fake(() => jpeg(404))
    expect(await lookupThumbnail('dQw4w9WgXcQ', { fetcher })).toEqual({ status: 'not_found', site: 'youtube' })
  })

  test('Vimeo: the original size and smaller resized copies', async () => {
    const { fetcher, seen } = fake((url) => {
      if (url.pathname === '/api/oembed.json')
        return json({
          title: 'The Mountain',
          author_name: 'TSO Photography',
          thumbnail_url: 'https://i.vimeocdn.com/video/452001751-8216e0570c96c8a6d2ea2f1d7e1a1c0e-d_1280?region=us',
          thumbnail_width: 1280,
          thumbnail_height: 720,
        })
    })
    const r = ok(await lookupThumbnail('https://vimeo.com/76979871', { fetcher }))
    expect(seen[0]).toContain('vimeo.com/api/oembed.json?width=1920&url=https%3A%2F%2Fvimeo.com%2F76979871')
    expect(r.images).toEqual([
      {
        url: 'https://i.vimeocdn.com/video/452001751-8216e0570c96c8a6d2ea2f1d7e1a1c0e-d_1280?region=us',
        width: 1280,
        height: 720,
        label: 'HD',
      },
      {
        url: 'https://i.vimeocdn.com/video/452001751-8216e0570c96c8a6d2ea2f1d7e1a1c0e-d_640x360',
        width: 640,
        height: 360,
        label: 'Medium',
      },
      { url: 'https://i.vimeocdn.com/video/452001751-8216e0570c96c8a6d2ea2f1d7e1a1c0e-d_295x166', width: 295, height: 166, label: 'Small' },
    ])
  })

  test('Vimeo: a private or deleted video is not found', async () => {
    const { fetcher } = fake(() => json({ error: 'not found' }, 404))
    expect(await lookupThumbnail('https://vimeo.com/1', { fetcher })).toEqual({ status: 'not_found', site: 'vimeo' })
  })

  test('Dailymotion: every size the API lists, largest first, without duplicates', async () => {
    const { fetcher } = fake((url) => {
      if (url.hostname === 'api.dailymotion.com')
        return json({
          id: 'xc3ozu2',
          title: 'A video',
          'owner.screenname': 'Someone',
          aspect_ratio: 1.7777,
          thumbnail_1080_url: 'https://s1.dmcdn.net/v/ABC/x1080',
          thumbnail_720_url: 'https://s1.dmcdn.net/v/ABC/x720',
          thumbnail_480_url: 'https://s1.dmcdn.net/v/ABC/x480',
          thumbnail_360_url: 'https://s1.dmcdn.net/v/ABC/x360',
          thumbnail_240_url: 'https://s1.dmcdn.net/v/ABC/x240',
          thumbnail_120_url: 'https://s1.dmcdn.net/v/ABC/x240',
        })
    })
    const r = ok(await lookupThumbnail('https://dai.ly/xc3ozu2', { fetcher }))
    expect(r.author).toBe('Someone')
    expect(r.images.map((i) => i.height)).toEqual([1080, 720, 480, 360, 240])
    expect(r.images[0]).toMatchObject({ width: 1920, label: 'Full HD' })
  })

  test("TikTok: the title from oEmbed and the cover from the page's share tags", async () => {
    const cover =
      'https://p16-common-sign.tiktokcdn.com/tos-maliva-p-0068/abc~tplv-photomode-video-share-card:1200:630:20.jpeg?x-expires=1&amp;x-signature=abc'
    const { fetcher, seen } = fake((url, req) => {
      if (url.pathname === '/oembed') return json({ title: 'Scramble up ur name', author_name: 'Scout' })
      if (url.pathname.startsWith('/@scout2015/video/')) {
        expect(req.headers.get('user-agent')).toContain('facebookexternalhit')
        return new Response(
          `<html><head><meta property="og:image" content="${cover}"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630"></head></html>`,
          { headers: { 'content-type': 'text/html' } },
        )
      }
    })
    const r = ok(await lookupThumbnail('https://www.tiktok.com/@scout2015/video/6718335390845095173', { fetcher }))
    expect(seen).toHaveLength(2)
    expect(r).toMatchObject({ site: 'tiktok', id: '6718335390845095173', title: 'Scramble up ur name', author: 'Scout' })
    expect(r.images).toEqual([{ url: cover.replace('&amp;', '&'), width: 1200, height: 630, label: 'Cover' }])
  })

  test('TikTok: a short link is followed on TikTok only', async () => {
    const { fetcher } = fake((url) => {
      if (url.hostname === 'vm.tiktok.com')
        return new Response(null, {
          status: 301,
          headers: { location: 'https://www.tiktok.com/@scout2015/video/6718335390845095173?_r=1' },
        })
      if (url.pathname === '/oembed')
        return json({ title: 'T', author_name: 'A', thumbnail_url: 'https://p16-common-sign.tiktokcdn.com/x.jpeg' })
      if (url.pathname.startsWith('/@scout2015/video/')) return new Response('<html></html>', { headers: { 'content-type': 'text/html' } })
    })
    const r = ok(await lookupThumbnail('https://vm.tiktok.com/ZMabc123/', { fetcher }))
    expect(r.id).toBe('6718335390845095173')
  })

  test('TikTok: a short link redirecting off TikTok is refused', async () => {
    const { fetcher, seen } = fake((url) =>
      url.hostname === 'vm.tiktok.com' ? new Response(null, { status: 302, headers: { location: 'https://evil.test/' } }) : undefined,
    )
    const r = await lookupThumbnail('https://vm.tiktok.com/ZMabc123/', { fetcher })
    expect(r.status).toBe('error')
    expect(seen.some((u) => u.includes('evil.test'))).toBe(false)
  })

  test('Pinterest: the larger sizes that exist, from the oEmbed thumbnail', async () => {
    const { fetcher } = fake((url) => {
      if (url.pathname === '/oembed.json')
        return json({
          title: 'Pin',
          author_name: 'Board',
          thumbnail_url: 'https://i.pinimg.com/236x/ab/cd/ef/abcdef.jpg',
          thumbnail_width: 236,
          thumbnail_height: 354,
        })
      if (url.hostname === 'i.pinimg.com') return url.pathname.startsWith('/originals/') ? jpeg(403) : jpeg()
    })
    const r = ok(await lookupThumbnail('https://www.pinterest.com/pin/99360735500167749/', { fetcher }))
    expect(r.images.map((i) => [i.url, i.width, i.height])).toEqual([
      ['https://i.pinimg.com/736x/ab/cd/ef/abcdef.jpg', 736, 1104],
      ['https://i.pinimg.com/474x/ab/cd/ef/abcdef.jpg', 474, 711],
      ['https://i.pinimg.com/236x/ab/cd/ef/abcdef.jpg', 236, 354],
    ])
  })

  test('Bluesky: a video post gives its cover; images give each image', async () => {
    const post = (embed: unknown) =>
      json({ thread: { post: { author: { handle: 'bsky.app', displayName: 'Bluesky' }, record: { text: 'Hello' }, embed } } })
    let embed: unknown = {
      $type: 'app.bsky.embed.video#view',
      thumbnail: 'https://video.bsky.app/watch/did/abc/thumbnail.jpg',
      aspectRatio: { width: 16, height: 9 },
    }
    const { fetcher, seen } = fake((url) => (url.hostname === 'public.api.bsky.app' ? post(embed) : undefined))
    const video = ok(await lookupThumbnail('https://bsky.app/profile/bsky.app/post/3l6oveex3ii2l', { fetcher }))
    expect(seen[0]).toContain('uri=at%3A%2F%2Fbsky.app%2Fapp.bsky.feed.post%2F3l6oveex3ii2l')
    expect(video).toMatchObject({ title: 'Hello', author: 'Bluesky' })
    expect(video.images).toEqual([
      { url: 'https://video.bsky.app/watch/did/abc/thumbnail.jpg', width: null, height: null, label: 'Video cover' },
    ])

    embed = {
      $type: 'app.bsky.embed.recordWithMedia#view',
      media: {
        $type: 'app.bsky.embed.images#view',
        images: [{ fullsize: 'https://cdn.bsky.app/img/a.jpg' }, { fullsize: 'https://evil.test/b.jpg' }],
      },
    }
    const images = ok(await lookupThumbnail('https://bsky.app/profile/bsky.app/post/3l6oveex3ii2m', { fetcher }))
    // Images on other hosts are never passed on.
    expect(images.images.map((i) => i.url)).toEqual(['https://cdn.bsky.app/img/a.jpg'])
  })

  test('Bluesky: a text-only post has no thumbnail', async () => {
    const { fetcher } = fake(() => json({ thread: { post: { record: { text: 'hi' } } } }))
    expect(await lookupThumbnail('https://bsky.app/profile/bsky.app/post/3l6oveex3ii2l', { fetcher })).toEqual({
      status: 'not_found',
      site: 'bluesky',
    })
  })

  test('Loom and Streamable: the oEmbed thumbnail', async () => {
    const { fetcher } = fake((url) => {
      if (url.hostname === 'www.loom.com')
        return json({
          title: 'Demo',
          thumbnail_url: 'https://cdn.loom.com/sessions/thumbnails/abc-00001.jpg',
          thumbnail_width: 1280,
          thumbnail_height: 960,
        })
      if (url.hostname === 'api.streamable.com')
        return json({
          title: 'moo',
          thumbnail_url: 'https://cdn-cf-west.streamable.com/image/moo.jpg?Expires=1&Signature=x',
          width: 568,
          height: 320,
        })
    })
    const loom = ok(await lookupThumbnail('https://www.loom.com/share/0281766fa2d04bb788eaf19e65135184', { fetcher }))
    expect(loom.images[0]).toMatchObject({ width: 1280, height: 960, label: 'HD' })
    const streamable = ok(await lookupThumbnail('https://streamable.com/moo', { fetcher }))
    expect(streamable.images[0]).toMatchObject({
      url: 'https://cdn-cf-west.streamable.com/image/moo.jpg?Expires=1&Signature=x',
      width: 568,
      height: 320,
    })
  })

  test('X: each photo at its original and smaller named sizes, through the syndication service', async () => {
    const { fetcher, seen } = fake((url) => {
      if (url.hostname === 'cdn.syndication.twimg.com')
        return json({
          __typename: 'Tweet',
          id_str: '1585341984679469056',
          text: 'Entering Twitter HQ',
          user: { name: 'Someone' },
          mediaDetails: [
            { type: 'photo', media_url_https: 'https://pbs.twimg.com/media/Abc.jpg', original_info: { width: 4096, height: 2048 } },
            {
              type: 'video',
              media_url_https: 'https://pbs.twimg.com/ext_tw_video_thumb/1/pu/img/Def.jpg',
              original_info: { width: 640, height: 360 },
            },
          ],
        })
    })
    const r = ok(await lookupThumbnail('https://x.com/someone/status/1585341984679469056', { fetcher }))
    expect(seen[0]).toStartWith('https://cdn.syndication.twimg.com/tweet-result?id=1585341984679469056&token=')
    expect(r).toMatchObject({ site: 'x', id: '1585341984679469056', title: 'Entering Twitter HQ', author: 'Someone' })
    expect(r.images.map((i) => [i.url, i.width, i.height, i.label])).toEqual([
      ['https://pbs.twimg.com/media/Abc?format=jpg&name=orig', 4096, 2048, 'Image 1 (Original)'],
      ['https://pbs.twimg.com/media/Abc?format=jpg&name=large', 2048, 1024, 'Image 1 (Large)'],
      ['https://pbs.twimg.com/media/Abc?format=jpg&name=medium', 1200, 600, 'Image 1 (Medium)'],
      ['https://pbs.twimg.com/media/Abc?format=jpg&name=small', 680, 340, 'Image 1 (Small)'],
      ['https://pbs.twimg.com/ext_tw_video_thumb/1/pu/img/Def?format=jpg&name=orig', 640, 360, 'Video cover 2 (Original)'],
    ])
  })

  test('X: a deleted or text-only post has no thumbnail', async () => {
    const gone = fake(() => json({ __typename: 'TweetTombstone' }))
    expect(await lookupThumbnail('https://x.com/a/status/1585341984679469056', { fetcher: gone.fetcher })).toEqual({
      status: 'not_found',
      site: 'x',
    })
    const text = fake(() => json({ __typename: 'Tweet', id_str: '1', text: 'hi' }))
    expect(await lookupThumbnail('https://x.com/a/status/1585341984679469057', { fetcher: text.fetcher })).toEqual({
      status: 'not_found',
      site: 'x',
    })
  })

  test("Kick: a clip's cover from Kick's clip API", async () => {
    const { fetcher, seen } = fake((url) => {
      if (url.hostname === 'kick.com')
        return json({
          clip: {
            title: 'soda',
            thumbnail_url: 'https://clips.kick.com/clips/dh/clip_01H811MXG4FBR62FXPE1AXABDH/thumbnail.png',
            channel: { username: 'xQc' },
          },
        })
    })
    const r = ok(await lookupThumbnail('https://kick.com/xqc?clip=clip_01H811MXG4FBR62FXPE1AXABDH', { fetcher }))
    expect(seen).toEqual(['https://kick.com/api/v2/clips/clip_01H811MXG4FBR62FXPE1AXABDH'])
    expect(r).toMatchObject({ site: 'kick', title: 'soda', author: 'xQc' })
    expect(r.images[0].url).toBe('https://clips.kick.com/clips/dh/clip_01H811MXG4FBR62FXPE1AXABDH/thumbnail.png')
  })

  test("LinkedIn: a public post's share image, from the post's own address", async () => {
    const page = `<html><head>
      <meta property="og:title" content="Plugins for Copilot &amp; AI apps | Microsoft">
      <meta property="og:image" content="https://media.licdn.com/dms/image/v2/D4D/image-shrink_1280/0/1?e=2147483647&amp;v=beta&amp;t=abc">
      </head></html>`
    const { fetcher, seen } = fake((url) => {
      if (url.hostname === 'www.linkedin.com') return new Response(page, { headers: { 'content-type': 'text/html' } })
    })
    const r = ok(await lookupThumbnail('https://www.linkedin.com/posts/microsoft_x-activity-7120309466125807618-8E0D', { fetcher }))
    expect(seen).toEqual(['https://www.linkedin.com/feed/update/urn:li:activity:7120309466125807618/'])
    expect(r).toMatchObject({ site: 'linkedin', title: 'Plugins for Copilot & AI apps' })
    expect(r.images[0].url).toBe('https://media.licdn.com/dms/image/v2/D4D/image-shrink_1280/0/1?e=2147483647&v=beta&t=abc')
  })

  test('LinkedIn: a post behind the sign-in wall is not found', async () => {
    const { fetcher } = fake((url) => {
      if (url.pathname.startsWith('/feed/update/'))
        return new Response(null, { status: 302, headers: { location: 'https://www.linkedin.com/authwall?trk=x' } })
      if (url.pathname === '/authwall')
        return new Response('<meta property="og:image" content="https://media.licdn.com/logo.png">', {
          headers: { 'content-type': 'text/html' },
        })
    })
    expect(await lookupThumbnail('https://www.linkedin.com/feed/update/urn:li:activity:7120309466125807618/', { fetcher })).toEqual({
      status: 'not_found',
      site: 'linkedin',
    })
  })

  test("Instagram: a public post's share image, labelled as a preview at its real size", async () => {
    const page = `<html><head>
      <meta property="og:title" content="Just An Egg &#x1f95a; on Instagram: &quot;Let&#x2019;s set a record&quot;">
      <meta property="og:image" content="https://scontent-lga3-2.cdninstagram.com/v/t51/1_n.jpg?stp=c116.0.351.350a_s640x640&amp;_nc_ht=x">
      </head></html>`
    const { fetcher, seen } = fake((url) => {
      if (url.hostname === 'www.instagram.com') return new Response(page, { headers: { 'content-type': 'text/html' } })
      if (url.hostname === 'scontent-lga3-2.cdninstagram.com')
        return new Response(jpegHeader(351, 350), { headers: { 'content-type': 'image/jpeg' } })
    })
    const r = ok(await lookupThumbnail('https://www.instagram.com/reel/BsOGulcndj-/?igsh=x', { fetcher }))
    expect(seen[0]).toBe('https://www.instagram.com/p/BsOGulcndj-/')
    expect(r).toMatchObject({ site: 'instagram', id: 'BsOGulcndj-', title: 'Let’s set a record', author: 'Just An Egg 🥚' })
    expect(r.images).toEqual([
      {
        url: 'https://scontent-lga3-2.cdninstagram.com/v/t51/1_n.jpg?stp=c116.0.351.350a_s640x640&_nc_ht=x',
        width: 351,
        height: 350,
        label: 'Preview image',
      },
    ])
  })

  test('Instagram: a private post (no share tags) or the login wall is not found, with one request', async () => {
    const empty = fake(
      () => new Response('<html><head><title>Instagram</title></head></html>', { headers: { 'content-type': 'text/html' } }),
    )
    expect(await lookupThumbnail('https://www.instagram.com/p/BsOGulcndj-/', { fetcher: empty.fetcher })).toEqual({
      status: 'not_found',
      site: 'instagram',
    })
    expect(empty.seen).toHaveLength(1)
    const wall = fake((url) => {
      if (url.pathname.startsWith('/p/'))
        return new Response(null, { status: 302, headers: { location: 'https://www.instagram.com/accounts/login/?next=/p/x/' } })
      return new Response('<meta property="og:image" content="https://scontent-lga3-2.cdninstagram.com/logo.jpg">', {
        headers: { 'content-type': 'text/html' },
      })
    })
    expect(await lookupThumbnail('https://www.instagram.com/p/BsOGulcndj-/', { fetcher: wall.fetcher })).toEqual({
      status: 'not_found',
      site: 'instagram',
    })
  })

  test('Instagram: a long caption is cut at a word, with an ellipsis', async () => {
    const long =
      'Let’s set a world record together and get the most liked post on Instagram. Beating the current world record held by Kylie Jenner (18 million)! We got this'
    const page = `<meta property="og:title" content="Just An Egg on Instagram: &quot;${long}&quot;">
      <meta property="og:image" content="https://scontent-lga3-2.cdninstagram.com/v/1_n.jpg">`
    const { fetcher } = fake((url) => {
      if (url.hostname === 'www.instagram.com') return new Response(page, { headers: { 'content-type': 'text/html' } })
      if (url.hostname === 'scontent-lga3-2.cdninstagram.com') return new Response('x', { status: 404 })
    })
    const r = ok(await lookupThumbnail('https://www.instagram.com/p/BsOGulcndj-/', { fetcher }))
    expect(r.title).toBe(
      'Let’s set a world record together and get the most liked post on Instagram. Beating the current world record held by Kylie Jenner (18…',
    )
    expect(r.title!.length).toBeLessThanOrEqual(140)
  })

  test("Facebook: a public video's cover, from /watch/?v=, at its real size", async () => {
    const page = `<html><head>
      <meta property="og:title" content="75M views &#xb7; 141K shares | Today, we remember | Facebook">
      <meta property="og:image" content="https://scontent-lga3-3.xx.fbcdn.net/v/t15/1_n.jpg?_nc_cat=106&amp;oh=abc">
      </head></html>`
    const { fetcher, seen } = fake((url) => {
      if (url.pathname === '/watch/')
        return new Response(null, { status: 302, headers: { location: 'https://www.facebook.com/facebook/videos/10155278547321729/' } })
      if (url.hostname === 'www.facebook.com') return new Response(page, { headers: { 'content-type': 'text/html' } })
      if (url.hostname === 'scontent-lga3-3.xx.fbcdn.net')
        return new Response(jpegHeader(1280, 719), { headers: { 'content-type': 'image/jpeg' } })
    })
    const r = ok(await lookupThumbnail('https://www.facebook.com/reel/10155278547321729', { fetcher }))
    expect(seen[0]).toBe('https://www.facebook.com/watch/?v=10155278547321729')
    expect(r).toMatchObject({ site: 'facebook', title: 'Today, we remember', author: 'Facebook' })
    expect(r.images).toEqual([
      { url: 'https://scontent-lga3-3.xx.fbcdn.net/v/t15/1_n.jpg?_nc_cat=106&oh=abc', width: 1280, height: 719, label: 'Cover image' },
    ])
  })

  test('Facebook: the login page is not found, and an image whose size we cannot read is still a preview', async () => {
    const wall = fake((url) => {
      if (url.pathname === '/watch/')
        return new Response(null, { status: 302, headers: { location: 'https://www.facebook.com/login/?next=x' } })
      return new Response('<meta property="og:image" content="https://scontent-lga3-3.xx.fbcdn.net/logo.jpg">', {
        headers: { 'content-type': 'text/html' },
      })
    })
    expect(await lookupThumbnail('https://www.facebook.com/watch/?v=977703641454654', { fetcher: wall.fetcher })).toEqual({
      status: 'not_found',
      site: 'facebook',
    })
    const noSize = fake((url) => {
      if (url.hostname === 'www.facebook.com')
        return new Response('<meta property="og:image" content="https://scontent-lga3-3.xx.fbcdn.net/a.jpg">', {
          headers: { 'content-type': 'text/html' },
        })
      return new Response('nope', { status: 403 })
    })
    const r = ok(await lookupThumbnail('https://www.facebook.com/watch/?v=977703641454654', { fetcher: noSize.fetcher }))
    expect(r.images).toEqual([{ url: 'https://scontent-lga3-3.xx.fbcdn.net/a.jpg', width: null, height: null, label: 'Preview image' }])
  })

  test('an image on a host outside the list is never returned', async () => {
    const { fetcher } = fake(() => json({ thumbnail_url: 'https://evil.test/x.jpg' }))
    expect(await lookupThumbnail('https://www.loom.com/share/0281766fa2d04bb788eaf19e65135184', { fetcher })).toEqual({
      status: 'not_found',
      site: 'loom',
    })
  })

  test('an unsupported link makes no request', async () => {
    const { fetcher, seen } = fake(() => json({}))
    expect(await lookupThumbnail('https://www.twitch.tv/videos/1', { fetcher })).toEqual({ status: 'unsupported' })
    expect(await lookupThumbnail('http://169.254.169.254/latest/meta-data', { fetcher })).toEqual({ status: 'unsupported' })
    expect(seen).toEqual([])
  })

  test('a site that fails comes back as an error, and is not cached', async () => {
    const store = new Map<string, ThumbnailResult>()
    const cache: ThumbnailCache = { get: async (k) => store.get(k) ?? null, put: async (k, v) => void store.set(k, v) }
    const { fetcher } = fake(() => new Response('', { status: 503 }))
    const r = await lookupThumbnail('https://vimeo.com/76979871', { fetcher, cache })
    expect(r).toEqual({ status: 'error', site: 'vimeo', message: 'The site could not be reached.' })
    expect(store.size).toBe(0)
  })

  test('results are cached by site and id', async () => {
    const store = new Map<string, ThumbnailResult>()
    const ttls: number[] = []
    const cache: ThumbnailCache = {
      get: async (k) => store.get(k) ?? null,
      put: async (k, v, ttl) => {
        store.set(k, v)
        ttls.push(ttl)
      },
    }
    const { fetcher, seen } = fake((url) =>
      url.hostname === 'api.dailymotion.com' ? json({ thumbnail_240_url: 'https://s1.dmcdn.net/v/A/x240' }) : undefined,
    )
    await lookupThumbnail('https://dai.ly/xc3ozu2', { fetcher, cache })
    await lookupThumbnail('https://www.dailymotion.com/video/xc3ozu2', { fetcher, cache })
    expect(seen).toHaveLength(1)
    expect([...store.keys()]).toEqual(['dailymotion/xc3ozu2'])
    expect(ttls).toEqual([6 * 3600])
  })
})

describe('fetchThumbnailImage', () => {
  test('downloads an allowed image', async () => {
    const { fetcher } = fake(() => jpeg())
    const r = await fetchThumbnailImage('https://i.ytimg.com/vi/dQw4w9WgXcQ/hqdefault.jpg', { fetcher })
    expect(r).toMatchObject({ type: 'image/jpeg', ext: 'jpg' })
    expect(r.bytes.byteLength).toBe(4)
  })

  test.each([
    'https://evil.test/x.jpg',
    'http://i.ytimg.com/vi/x/hqdefault.jpg',
    'https://i.ytimg.com:8443/vi/x/hqdefault.jpg',
    'https://user:pw@i.ytimg.com/vi/x/hqdefault.jpg',
    'https://169.254.169.254/latest/meta-data',
    'https://localhost/x.jpg',
    'not a url',
  ])('refuses %s without fetching it', async (url) => {
    const { fetcher, seen } = fake(() => jpeg())
    const e = await fetchThumbnailImage(url, { fetcher }).catch((x: unknown) => x)
    expect(e).toBeInstanceOf(ThumbnailImageError)
    expect((e as ThumbnailImageError).reason).toBe('not_allowed')
    expect(seen).toEqual([])
  })

  test('refuses a redirect to a host outside the list', async () => {
    const { fetcher, seen } = fake((url) =>
      url.hostname === 'i.ytimg.com' ? new Response(null, { status: 302, headers: { location: 'https://evil.test/x.jpg' } }) : jpeg(),
    )
    const e = await fetchThumbnailImage('https://i.ytimg.com/vi/x/hqdefault.jpg', { fetcher }).catch((x: unknown) => x)
    expect((e as ThumbnailImageError).reason).toBe('unavailable')
    expect(seen).toEqual(['https://i.ytimg.com/vi/x/hqdefault.jpg'])
  })

  test('refuses what is not an image', async () => {
    const { fetcher } = fake(() => new Response('<html>', { headers: { 'content-type': 'text/html' } }))
    const e = await fetchThumbnailImage('https://i.ytimg.com/vi/x/hqdefault.jpg', { fetcher }).catch((x: unknown) => x)
    expect((e as ThumbnailImageError).reason).toBe('not_image')
  })

  test('reads the type from the bytes when the CDN sends octet-stream (Loom)', async () => {
    const octet = (body: Uint8Array<ArrayBuffer>) => new Response(body, { headers: { 'content-type': 'application/octet-stream' } })
    const jpg = new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 0, 0x10])
    const ok = await fetchThumbnailImage('https://cdn.loom.com/sessions/thumbnails/abc-00001.jpg', {
      fetcher: fake(() => octet(jpg)).fetcher,
    })
    expect([ok.type, ok.ext]).toEqual(['image/jpeg', 'jpg'])
    const html = new TextEncoder().encode('<html><script>')
    const e = await fetchThumbnailImage('https://cdn.loom.com/sessions/thumbnails/abc-00001.jpg', {
      fetcher: fake(() => octet(html)).fetcher,
    }).catch((x: unknown) => x)
    expect((e as ThumbnailImageError).reason).toBe('not_image')
  })

  test('refuses an image over 10 MB, even without a length header', async () => {
    const big = new ReadableStream<Uint8Array>({
      pull(c) {
        c.enqueue(new Uint8Array(1024 * 1024))
      },
    })
    const { fetcher } = fake(() => new Response(big, { headers: { 'content-type': 'image/png' } }))
    const e = await fetchThumbnailImage('https://i.ytimg.com/vi/x/hqdefault.jpg', { fetcher }).catch((x: unknown) => x)
    expect((e as ThumbnailImageError).reason).toBe('too_large')
    expect(MAX_THUMBNAIL_BYTES).toBe(10 * 1024 * 1024)
  })
})

/** The first bytes of a JPEG: SOI, an APP0 segment, then a baseline start-of-frame with the size. */
function jpegHeader(width: number, height: number): Uint8Array<ArrayBuffer> {
  const app0 = [0xff, 0xe0, 0x00, 0x10, ...'JFIF'.split('').map((c) => c.charCodeAt(0)), 0, 1, 1, 0, 0, 1, 0, 1, 0, 0]
  const sof = [0xff, 0xc0, 0x00, 0x11, 8, height >> 8, height & 0xff, width >> 8, width & 0xff, 3, 1, 0x22, 0, 2, 0x11, 1, 3, 0x11, 1]
  return new Uint8Array([0xff, 0xd8, ...app0, ...sof, 0xff, 0xd9])
}

describe('imageSize', () => {
  test('reads JPEG, PNG and WebP headers', () => {
    expect(imageSize(jpegHeader(640, 360))).toEqual({ width: 640, height: 360 })
    const png = new Uint8Array(24)
    png.set([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 13, 0x49, 0x48, 0x44, 0x52, 0, 0, 5, 0, 0, 0, 2, 0xd0])
    expect(imageSize(png)).toEqual({ width: 1280, height: 720 })
    const webp = new Uint8Array(30)
    const ascii = (at: number, text: string) =>
      webp.set(
        [...text].map((c) => c.charCodeAt(0)),
        at,
      )
    ascii(0, 'RIFF')
    ascii(8, 'WEBPVP8X')
    webp.set([0x7f, 0x02, 0x00, 0xcf, 0x02, 0x00], 24) // 640 × 720
    expect(imageSize(webp)).toEqual({ width: 640, height: 720 })
  })

  test('gives up on anything else', () => {
    expect(imageSize(new Uint8Array())).toBeNull()
    expect(imageSize(new TextEncoder().encode('<html>not an image</html>'))).toBeNull()
    expect(imageSize(new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 0x00]))).toBeNull()
  })
})
