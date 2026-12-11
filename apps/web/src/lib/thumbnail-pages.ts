import { THUMBNAIL_SITES, type ThumbnailSite } from '@jgb/core/thumbnail-sites'

/**
 * The Thumbnail tool's per-site pages (/thumbnail/<slug>): address, title, description and h1.
 * Route heads and the sitemap read this, so it ships in the main bundle: strings only. The rest of
 * each page's copy (FAQ, placeholder, help) lives with the component (components/thumbnail/sites.ts).
 */
export type ThumbnailPage = {
  site: ThumbnailSite
  /** URL segment: /thumbnail/<slug>. */
  slug: string
  /** <title> before " | Tools". */
  seoTitle: string
  seoDescription: string
  h1: string
  /** One line under the h1. */
  intro: string
}

const page = (site: ThumbnailSite, slug: string, name: string, what: string, seoDescription: string, seoTitle?: string): ThumbnailPage => ({
  site,
  slug,
  seoTitle: seoTitle ?? `${name} Thumbnail Downloader: Free, No Sign-up`,
  seoDescription,
  h1: `${name} Thumbnail Downloader`,
  intro: `Paste ${/^[AEIOU]/.test(name) ? 'an' : 'a'} ${name} link to get the ${what} in every size there is. Free download.`,
})

export const THUMBNAIL_PAGES: Record<ThumbnailSite, ThumbnailPage> = {
  youtube: page(
    'youtube',
    'youtube',
    'YouTube',
    'video’s thumbnail',
    'Paste any YouTube link to download the video thumbnail in every size, up to 1280×720 HD. Works with Shorts, live and embed links. Free.',
    'HD YouTube Thumbnail Downloader: Free, No Sign-up',
  ),
  vimeo: page(
    'vimeo',
    'vimeo',
    'Vimeo',
    'video’s thumbnail',
    'Paste a Vimeo link to download the video thumbnail in full size, up to the video’s own resolution. Works with private links that carry a hash. Free.',
  ),
  dailymotion: page(
    'dailymotion',
    'dailymotion',
    'Dailymotion',
    'video’s thumbnail',
    'Paste a Dailymotion or dai.ly link to download the video thumbnail in every size, up to 1080p. Free, no sign-up, nothing to install.',
  ),
  tiktok: page(
    'tiktok',
    'tiktok',
    'TikTok',
    'video’s cover image',
    'Paste a TikTok link to download the video’s cover image. Works with full links and vm.tiktok.com short links. Free, no sign-up, no watermark added.',
  ),
  pinterest: page(
    'pinterest',
    'pinterest',
    'Pinterest',
    'pin’s image',
    'Paste a Pinterest pin or pin.it link to download the pin’s image or video cover at its original size. Free, no sign-up, nothing to install.',
  ),
  bluesky: page(
    'bluesky',
    'bluesky',
    'Bluesky',
    'post’s video thumbnail or images',
    'Paste a Bluesky post link to download its video thumbnail or images at full size. Free, no sign-up, nothing to install.',
  ),
  loom: page(
    'loom',
    'loom',
    'Loom',
    'video’s thumbnail',
    'Paste a Loom share link to download the video’s thumbnail image. Handy for docs, emails and slides. Free, no sign-up, nothing to install.',
  ),
  streamable: page(
    'streamable',
    'streamable',
    'Streamable',
    'video’s thumbnail',
    'Paste a Streamable link to download the video’s thumbnail image. Free, no sign-up, nothing to install, works on phone and desktop.',
  ),
  x: page(
    'x',
    'twitter',
    'X (Twitter)',
    'post’s video thumbnail or images',
    'Paste an X (Twitter) post link to download its video thumbnail or images in every size, up to the original. Free, no sign-up, no app needed.',
    'X (Twitter) Thumbnail Downloader: Free, No Sign-up',
  ),
  kick: page(
    'kick',
    'kick',
    'Kick',
    'clip’s thumbnail',
    'Paste a Kick clip link to download the clip’s thumbnail image. Free, no sign-up, nothing to install, works on phone and desktop.',
  ),
  linkedin: page(
    'linkedin',
    'linkedin',
    'LinkedIn',
    'post’s video thumbnail or image',
    'Paste a public LinkedIn post link to download its video thumbnail or image. Free, no sign-up, nothing to install.',
  ),
  instagram: page(
    'instagram',
    'instagram',
    'Instagram',
    'post’s or reel’s cover image',
    'Paste a public Instagram post or reel link to download its cover image, at its real size. Free, no sign-up, nothing to install.',
  ),
  facebook: page(
    'facebook',
    'facebook',
    'Facebook',
    'video’s or reel’s cover image',
    'Paste a public Facebook video or reel link to download its thumbnail, often in HD. Free, no sign-up, nothing to install.',
  ),
}

/** The per-site pages in the order the sites are listed. */
export const THUMBNAIL_PAGE_LIST: readonly ThumbnailPage[] = THUMBNAIL_SITES.map((s) => THUMBNAIL_PAGES[s])

export const thumbnailPageBySlug = (slug: string): ThumbnailPage | undefined => THUMBNAIL_PAGE_LIST.find((p) => p.slug === slug)

export const thumbnailPagePath = (site: ThumbnailSite) => `/thumbnail/${THUMBNAIL_PAGES[site].slug}`
