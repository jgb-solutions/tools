import { useEffect, useRef, useState } from 'react'
import { FaCheck, FaDownload, FaExternalLinkAlt } from 'react-icons/fa'
import { track } from '@/lib/track'
import { THUMB_SIZES, thumbUrl, watchUrl, type ThumbSize } from '@jgb/core/youtube'
import type { RecentThumbnail } from '@jgb/core/api'
import { saveRecentThumbnail } from '@/server/tools.functions'

type VideoInfo = { title: string | null; channel: string | null }
type SizeState = 'loading' | 'ok' | 'missing'

/** Title + channel from YouTube's public oEmbed endpoint (CORS-enabled). Null on any failure. */
async function fetchVideoInfo(id: string, signal: AbortSignal): Promise<VideoInfo> {
  try {
    const res = await fetch(`https://www.youtube.com/oembed?format=json&url=${encodeURIComponent(watchUrl(id))}`, { signal })
    if (!res.ok) return { title: null, channel: null }
    // Only the two text fields we use, checked (no schema library in the browser bundle).
    const json: unknown = await res.json()
    const text = (key: string): string | null => {
      const value: unknown = typeof json === 'object' && json !== null ? Reflect.get(json, key) : undefined
      return typeof value === 'string' ? value : null
    }
    return { title: text('title'), channel: text('author_name') }
  } catch {
    return { title: null, channel: null }
  }
}

/**
 * A YouTube video's thumbnails, exactly as the YouTube Thumbnail Downloader always worked: sizes
 * probed in the browser, downloaded straight from YouTube, and the video remembered in this
 * browser's recent list. (YouTube's images allow it, so they never pass through our server.)
 */
export function YouTubeResult({ videoId, onRecent }: { videoId: string; onRecent: (recent: RecentThumbnail[]) => void }) {
  const [info, setInfo] = useState<VideoInfo | null>(null)
  const [sizes, setSizes] = useState<Record<string, SizeState>>({})
  const [downloading, setDownloading] = useState<string | null>(null)
  const [downloaded, setDownloaded] = useState<string | null>(null)
  const [copied, setCopied] = useState<string | null>(null)
  const savedFor = useRef<string | null>(null)

  // Fetch title/channel, then remember the video for this browser (once per video). The parent
  // keys this component by video, so a new video starts with fresh state.
  useEffect(() => {
    const controller = new AbortController()
    fetchVideoInfo(videoId, controller.signal).then((result) => {
      if (controller.signal.aborted) return
      setInfo(result)
      if (savedFor.current === videoId) return
      savedFor.current = videoId
      saveRecentThumbnail({ data: { link: watchUrl(videoId), title: result.title, author: result.channel } })
        .then(onRecent)
        .catch(() => {})
    })
    return () => controller.abort()
  }, [videoId, onRecent])

  const onImage = (size: ThumbSize, img: HTMLImageElement | null, failed = false) => {
    if (!img && !failed) return
    // YouTube answers missing sizes with a 404 whose body is a 120×90 grey placeholder.
    const missing = failed || (size.key !== 'default' && img!.naturalWidth <= 120)
    setSizes((s) => ({ ...s, [size.key]: missing ? 'missing' : 'ok' }))
  }

  const download = async (size: ThumbSize) => {
    setDownloading(size.key)
    try {
      const blob = await (await fetch(thumbUrl(videoId, size.key))).blob()
      const href = URL.createObjectURL(blob)
      Object.assign(document.createElement('a'), { href, download: `youtube-${videoId}-${size.width}x${size.height}.jpg` }).click()
      setTimeout(() => URL.revokeObjectURL(href), 1000)
      track('youtube', 'download', size.key)
      setDownloaded(size.key)
      setTimeout(() => setDownloaded(null), 1500)
    } catch {
      window.open(thumbUrl(videoId, size.key), '_blank', 'noopener')
    } finally {
      setDownloading(null)
    }
  }

  const copyUrl = async (size: ThumbSize) => {
    try {
      await navigator.clipboard.writeText(thumbUrl(videoId, size.key))
      setCopied(size.key)
      setTimeout(() => setCopied(null), 1500)
    } catch {
      // Clipboard blocked; the Open button still works.
    }
  }

  const available = THUMB_SIZES.filter((s) => sizes[s.key] !== 'missing')
  const best = available.find((s) => sizes[s.key] === 'ok')

  return (
    <div className="mt-8">
      {/* Video info + hero preview */}
      <div className="mb-5 flex items-start justify-between gap-4">
        <div className="min-w-0">
          <h2 className="truncate text-lg font-bold text-white">{info?.title ?? (info ? 'Untitled video' : 'Loading video…')}</h2>
          <p className="text-sm text-slate-300">{info?.channel ?? ' '}</p>
        </div>
        <a
          href={watchUrl(videoId)}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex shrink-0 items-center gap-1.5 text-sm font-semibold text-slate-200 hover:text-white"
        >
          Watch <FaExternalLinkAlt className="text-xs" aria-hidden="true" />
        </a>
      </div>
      <div className="aspect-video overflow-hidden rounded-2xl border border-white/10 bg-black">
        {best && (
          <img src={thumbUrl(videoId, best.key)} alt={`Thumbnail: ${info?.title ?? videoId}`} className="h-full w-full object-cover" />
        )}
      </div>

      {/* Every size */}
      <ul className="mt-6 space-y-3" aria-label="Available sizes">
        {available.map((size) => (
          <li
            key={size.key}
            className={`flex items-center gap-4 rounded-2xl border border-white/10 bg-white/5 p-3 ${sizes[size.key] === 'ok' ? '' : 'opacity-60'}`}
          >
            <img
              src={thumbUrl(videoId, size.key)}
              alt=""
              ref={(img) => {
                // Cached images can finish loading before React attaches onLoad.
                if (img?.complete && img.naturalWidth > 0 && sizes[size.key] === undefined) onImage(size, img)
              }}
              onLoad={(e) => onImage(size, e.currentTarget)}
              onError={() => onImage(size, null, true)}
              className="h-12 w-20 shrink-0 rounded-lg bg-black object-cover"
            />
            <div className="min-w-0 flex-1">
              <div className="font-semibold text-white">{size.label}</div>
              <div className="text-xs tabular-nums text-slate-400">
                {size.width} × {size.height}
              </div>
            </div>
            <button
              type="button"
              onClick={() => copyUrl(size)}
              disabled={sizes[size.key] !== 'ok'}
              className="btn btn-sm hidden border border-white/15 bg-transparent text-slate-100 hover:bg-white/10 sm:inline-flex"
            >
              {copied === size.key ? 'Copied!' : 'Copy URL'}
            </button>
            <button
              type="button"
              onClick={() => download(size)}
              disabled={sizes[size.key] !== 'ok' || downloading === size.key}
              aria-label={`Download ${size.label} ${size.width}×${size.height}`}
              className="btn btn-sm border-0 bg-linear-to-r from-red-600 to-rose-700 text-white hover:from-red-500 hover:to-rose-600"
            >
              {downloaded === size.key ? <FaCheck aria-hidden="true" /> : <FaDownload aria-hidden="true" />}
              <span className="hidden sm:inline">{downloaded === size.key ? 'Saved' : 'Download'}</span>
            </button>
          </li>
        ))}
      </ul>
      {sizes.maxresdefault === 'missing' && (
        <p className="mt-3 pl-1 text-xs text-slate-400">No Full HD thumbnail: YouTube only makes one for videos uploaded in HD.</p>
      )}
    </div>
  )
}
