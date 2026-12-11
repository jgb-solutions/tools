/**
 * Checks the Thumbnail tool against the real sites, one sample link per supported site: the lookup
 * finds thumbnails and the first one downloads through our image proxy. CI never calls the sites
 * (they change, and would make CI flaky), so run this after changing the tool, and against a
 * Workers Builds preview before calling a site "supported":
 *
 *   bun scripts/thumbnail-live.ts                       # the lookup code directly, from this machine
 *   bun scripts/thumbnail-live.ts https://<preview>     # through a deployed site's /api/rpc
 */
import { THUMBNAIL_SITES, type ThumbnailSite } from '@jgb/core/thumbnail-sites'
import { createRpcClient } from '@jgb/core/rpc/client'
import { fetchThumbnailImage, lookupThumbnail } from '@jgb/core/outbound/thumbnail'
import type { ThumbnailResult } from '@jgb/core/api'

const SAMPLES: Record<ThumbnailSite, string> = {
  youtube: 'https://www.youtube.com/watch?v=dQw4w9WgXcQ',
  vimeo: 'https://vimeo.com/76979871',
  dailymotion: 'https://www.dailymotion.com/video/xc3ozu2',
  tiktok: 'https://www.tiktok.com/@scout2015/video/6718335390845095173',
  pinterest: 'https://www.pinterest.com/pin/99360735500167749/',
  bluesky: 'https://bsky.app/profile/bsky.app/post/3n2m24be4e223',
  loom: 'https://www.loom.com/share/0281766fa2d04bb788eaf19e65135184',
  streamable: 'https://streamable.com/moo',
  x: 'https://x.com/elonmusk/status/1585341984679469056',
  kick: 'https://kick.com/xqc/clips/clip_01H811MXG4FBR62FXPE1AXABDH',
  linkedin: 'https://www.linkedin.com/posts/microsoft_how-to-transform-work-with-plugins-for-microsoft-activity-7120309466125807618-8E0D',
  instagram: 'https://www.instagram.com/p/BsOGulcndj-/',
  facebook: 'https://www.facebook.com/facebook/videos/10155278547321729/',
}

const base = process.argv[2]
const rpc = base ? createRpcClient({ origin: base }) : null

async function lookup(url: string): Promise<ThumbnailResult> {
  return rpc ? rpc.thumbnail.lookup({ url }) : lookupThumbnail(url)
}
async function download(url: string): Promise<{ size: number; type: string }> {
  if (rpc) {
    const file = await rpc.thumbnail.image({ url, name: 'live-check' })
    return { size: file.size, type: file.type }
  }
  const { bytes, type } = await fetchThumbnailImage(url)
  return { size: bytes.byteLength, type }
}

let failed = 0
for (const site of THUMBNAIL_SITES) {
  const started = Date.now()
  try {
    const result = await lookup(SAMPLES[site])
    if (result.status !== 'ok') throw new Error(JSON.stringify(result))
    const first = result.images[0]
    const file = await download(first.url)
    const sizes = result.images.map((i) => (i.width && i.height ? `${i.width}x${i.height}` : i.label)).join(', ')
    console.log(
      `ok   ${site.padEnd(12)} ${Date.now() - started} ms  "${result.title?.slice(0, 40) ?? ''}"  [${sizes}]  ${file.type} ${file.size} B`,
    )
  } catch (e) {
    failed++
    console.log(`FAIL ${site.padEnd(12)} ${e instanceof Error ? e.message : String(e)}`)
  }
}
process.exit(failed ? 1 : 0)
