import { useState } from 'react'
import { FaCheck, FaDownload, FaExternalLinkAlt } from 'react-icons/fa'
import type { ThumbnailImage, ThumbnailResult } from '@jgb/core/api'
import { THUMBNAIL_SITE_NAMES, thumbnailFileName } from '@jgb/core/thumbnail-sites'
import { downloadThumbnail } from '@/server/tools.functions'

type Found = Extract<ThumbnailResult, { status: 'ok' }>

/** The image to show large: the smallest one at least 640 wide (originals can be several MB), else the largest. */
function heroImage(images: ThumbnailImage[]): ThumbnailImage {
  const wide = images.filter((i) => (i.width ?? 0) >= 640)
  return wide.at(-1) ?? images[0]
}

const extOf = (url: string) => {
  const m = new URL(url).pathname.match(/\.(jpe?g|png|webp|gif|avif)$/i)
  return m ? m[1].toLowerCase().replace('jpeg', 'jpg') : 'jpg'
}

/**
 * A video's or post's thumbnails from any site but YouTube: every size the site has, largest
 * first. Downloads go through our server (thumbnail.image), since most of these image hosts don't
 * let a page save their images directly.
 */
export function SiteResult({ result, link }: { result: Found; link: string }) {
  const [downloading, setDownloading] = useState<string | null>(null)
  const [downloaded, setDownloaded] = useState<string | null>(null)
  const [failed, setFailed] = useState<string | null>(null)
  const [copied, setCopied] = useState<string | null>(null)
  const site = THUMBNAIL_SITE_NAMES[result.site]
  const hero = heroImage(result.images)
  const preview = result.images.at(-1) ?? hero

  const download = async (img: ThumbnailImage) => {
    setDownloading(img.url)
    setFailed(null)
    try {
      const res = await downloadThumbnail({
        data: { url: img.url, name: thumbnailFileName(result.site, result.id, img.width, img.height, extOf(img.url)) },
      })
      const name = res.headers.get('content-disposition')?.match(/filename="([^"]+)"/)?.[1] ?? `${result.site}-thumbnail.jpg`
      const href = URL.createObjectURL(await res.blob())
      Object.assign(document.createElement('a'), { href, download: name }).click()
      setTimeout(() => URL.revokeObjectURL(href), 1000)
      setDownloaded(img.url)
      setTimeout(() => setDownloaded(null), 1500)
    } catch {
      setFailed(img.url)
    } finally {
      setDownloading(null)
    }
  }

  const copyUrl = async (img: ThumbnailImage) => {
    try {
      await navigator.clipboard.writeText(img.url)
      setCopied(img.url)
      setTimeout(() => setCopied(null), 1500)
    } catch {
      // Clipboard blocked; Download still works.
    }
  }

  return (
    <div className="mt-8">
      <div className="mb-5 flex items-start justify-between gap-4">
        <div className="min-w-0">
          <h2 className="line-clamp-2 text-lg font-bold text-white">
            {result.title ?? `${site} ${result.images.length > 1 ? 'images' : 'image'}`}
          </h2>
          <p className="text-sm text-slate-300">{result.author ?? site}</p>
        </div>
        <a
          href={link}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex shrink-0 items-center gap-1.5 text-sm font-semibold text-slate-200 hover:text-white"
        >
          Open on {site} <FaExternalLinkAlt className="text-xs" aria-hidden="true" />
        </a>
      </div>
      <div className="flex min-h-48 items-center justify-center overflow-hidden rounded-2xl border border-white/10 bg-black">
        <img
          src={hero.url}
          width={hero.width ?? undefined}
          height={hero.height ?? undefined}
          alt={`Thumbnail: ${result.title ?? site}`}
          referrerPolicy="no-referrer"
          className="max-h-[28rem] w-auto max-w-full object-contain"
        />
      </div>

      <ul className="mt-6 space-y-3" aria-label="Available sizes">
        {result.images.map((img) => (
          <li key={img.url} className="flex items-center gap-4 rounded-2xl border border-white/10 bg-white/5 p-3">
            <img
              src={img === hero || result.images.length === 1 ? hero.url : preview.url}
              alt=""
              loading="lazy"
              referrerPolicy="no-referrer"
              className="h-12 w-20 shrink-0 rounded-lg bg-black object-cover"
            />
            <div className="min-w-0 flex-1">
              <div className="truncate font-semibold text-white">{img.label}</div>
              <div className={`text-xs tabular-nums ${failed === img.url ? 'text-rose-300' : 'text-slate-400'}`}>
                {failed === img.url
                  ? 'Couldn’t download this one. Try again.'
                  : img.width && img.height
                    ? `${img.width} × ${img.height}`
                    : 'Size not given by the site'}
              </div>
            </div>
            <button
              type="button"
              onClick={() => copyUrl(img)}
              className="btn btn-sm hidden border border-white/15 bg-transparent text-slate-100 hover:bg-white/10 sm:inline-flex"
            >
              {copied === img.url ? 'Copied!' : 'Copy URL'}
            </button>
            <button
              type="button"
              onClick={() => download(img)}
              disabled={downloading === img.url}
              aria-label={`Download ${img.label}${img.width && img.height ? ` ${img.width}×${img.height}` : ''}`}
              className="btn btn-sm border-0 bg-linear-to-r from-red-600 to-rose-700 text-white hover:from-red-500 hover:to-rose-600"
            >
              {downloaded === img.url ? <FaCheck aria-hidden="true" /> : <FaDownload aria-hidden="true" />}
              <span className="hidden sm:inline">
                {downloaded === img.url ? 'Saved' : downloading === img.url ? 'Saving…' : 'Download'}
              </span>
            </button>
          </li>
        ))}
      </ul>
    </div>
  )
}
