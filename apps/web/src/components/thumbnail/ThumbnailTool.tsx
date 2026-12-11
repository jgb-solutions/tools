import { useEffect, useState } from 'react'
import { FaImage, FaLink } from 'react-icons/fa'
import { TimeAgo } from '@/components/LocalTime'
import { OptionPicker } from '@/components/tool/OptionPicker'
import { Faq, FieldLabel, RecentPanel } from '@/components/tool/sections'
import { SiteResult } from '@/components/thumbnail/SiteResult'
import { SITE_OPTIONS, SITE_UI } from '@/components/thumbnail/sites'
import { YouTubeResult } from '@/components/thumbnail/YouTubeResult'
import { useVisitorData } from '@/lib/use-visitor-data'
import { clearRecentThumbnails, getRecentThumbnails, lookupThumbnail, saveRecentThumbnail } from '@/server/tools.functions'
import { toolById } from '@/tools'
import type { RecentThumbnail, ThumbnailResult } from '@jgb/core/api'
import { rateLimitedFor, waitText } from '@jgb/core/rpc/errors'
import {
  detectThumbnailTarget,
  looksLikeLink,
  THUMBNAIL_SITE_NAMES,
  THUMBNAIL_SITES,
  thumbnailPageLink,
  type ThumbnailSite,
} from '@jgb/core/thumbnail-sites'
import { thumbUrl, watchUrl } from '@jgb/core/youtube'

// This browser's Recent thumbnails, from every site (anonymous device cookie), loaded once the static page opens.
const loadRecent = () => getRecentThumbnails()
const NO_RECENT: RecentThumbnail[] = []

type Lookup =
  | { status: 'idle' }
  | { status: 'loading'; url: string }
  | { status: 'done'; url: string; result: ThumbnailResult }
  | { status: 'limited'; url: string; retryAfterSec: number }
  | { status: 'failed'; url: string }

const GENERAL_FAQ = [
  {
    q: 'Where do the images come from?',
    a: 'From the site the video or post is on. YouTube’s images download straight from YouTube to your device; for the other sites, the image passes through our server on its way to you, since most of them don’t let a page save their images directly. Nothing is kept.',
  },
  {
    q: 'What do you save?',
    a: 'The links you look up, from any site (the site, the video or post id, a link to it, its title and author), are kept for this browser so they show under Recent, tied to an anonymous cookie, with no account; you can clear them anytime. The images themselves are never kept. We also count how many lookups each site gets, and keep a site’s answer for a few hours by its video or post id so the same link loads faster.',
  },
  {
    q: 'Can I use the thumbnails anywhere?',
    a: 'Thumbnails belong to the video’s creator. They’re fine for reference, previews and personal use; ask the creator before using them commercially.',
  },
]

const SITES_FAQ = {
  q: 'Which sites work?',
  a: `${THUMBNAIL_SITES.map((s) => THUMBNAIL_SITE_NAMES[s]).join(', ')}. Paste a link from any of them and the site is picked for you. Private posts and posts that need a sign-in can’t be read.`,
}

/**
 * The Thumbnail tool: pick a site (or just paste a link and it's picked for you), then every size
 * of the video's or post's thumbnail. YouTube keeps its own in-browser flow (YouTubeResult); every
 * other site is looked up on our server (thumbnail.lookup) and shown by SiteResult.
 *
 * `site` is the page's site (/thumbnail/<site>), or null on /thumbnail. `onVideo` keeps the
 * shareable ?v=<YouTube id> in the address.
 */
export function ThumbnailTool({
  site: pageSite,
  v,
  onVideo,
}: {
  site: ThumbnailSite | null
  v?: string
  onVideo: (id: string | null) => void
}) {
  const [site, setSite] = useState<ThumbnailSite>(pageSite ?? 'youtube')
  const [input, setInput] = useState(v ? watchUrl(v) : '')
  const [videoId, setVideoId] = useState<string | null>(v ?? null)
  const [lookup, setLookup] = useState<Lookup>({ status: 'idle' })
  const { data: recent = NO_RECENT, setData: setRecent } = useVisitorData(loadRecent, NO_RECENT)

  const theme = toolById('youtube').theme
  const ui = SITE_UI[site]
  const trimmed = input.trim()
  const target = trimmed ? detectThumbnailTarget(trimmed) : null
  const detected = target?.site ?? null
  const inputError =
    !trimmed || target ? null : looksLikeLink(trimmed) ? 'Links like this aren’t supported yet.' : 'That doesn’t look like a link.'

  // Pasting a link from another site picks that site.
  const changeInput = (value: string) => {
    setInput(value)
    const found = value.trim() ? detectThumbnailTarget(value.trim())?.site : undefined
    if (found) setSite(found)
  }

  // YouTube: show the video as soon as a valid link is pasted/typed (short debounce while typing).
  const ytId = target?.site === 'youtube' ? target.id : null
  useEffect(() => {
    if (!ytId || ytId === videoId) return
    const t = setTimeout(() => {
      setVideoId(ytId)
      onVideo(ytId)
    }, 250)
    return () => clearTimeout(t)
  }, [ytId, videoId, onVideo])

  // Any other site: look the link up on our server (debounced the same way).
  const otherUrl = detected && detected !== 'youtube' ? trimmed : null
  useEffect(() => {
    if (!otherUrl) return
    let cancelled = false
    const t = setTimeout(() => {
      setLookup({ status: 'loading', url: otherUrl })
      if (videoId) {
        setVideoId(null)
        onVideo(null)
      }
      lookupThumbnail({ data: { url: otherUrl } })
        .then((result) => {
          if (cancelled) return
          setLookup({ status: 'done', url: otherUrl, result })
          // Remember it under Recent (site, id, link, title and author; never the image addresses).
          if (result.status === 'ok')
            saveRecentThumbnail({ data: { link: otherUrl, title: result.title, author: result.author } })
              .then(setRecent)
              .catch(() => {})
        })
        .catch((e: unknown) => {
          if (cancelled) return
          const wait = rateLimitedFor(e)
          setLookup(wait !== null ? { status: 'limited', url: otherUrl, retryAfterSec: wait } : { status: 'failed', url: otherUrl })
        })
    }, 400)
    return () => {
      cancelled = true
      clearTimeout(t)
    }
    // videoId, onVideo and setRecent only matter at the moment the lookup starts.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [otherUrl])

  const pick = (next: ThumbnailSite) => {
    setSite(next)
    // A link from another site no longer fits the picked one.
    if (detected && detected !== next) setInput('')
  }

  const clearRecent = () => {
    setRecent([])
    clearRecentThumbnails().catch(() => {})
  }

  const onYouTube = site === 'youtube'
  const currentLink = target ? thumbnailPageLink(target) : null
  const showYouTube = onYouTube && videoId !== null && (!trimmed || ytId === videoId)
  const shown = !onYouTube && lookup.status !== 'idle' && lookup.url === otherUrl ? lookup : null
  const openLink = (url: string) => (/^https?:\/\//i.test(url) ? url : `https://${url}`)

  return (
    <>
      {/* Tool on the left, Recent thumbnails on the right (desktop); stacked on mobile. */}
      <div className='mx-auto max-w-6xl lg:grid lg:grid-cols-[minmax(0,1fr)_20rem] lg:gap-x-8 lg:[grid-template-areas:"card_side"]'>
        <section
          aria-label="Thumbnail"
          className="lg:[grid-area:card] min-w-0 rounded-3xl border border-white/15 bg-slate-900/90 p-6 md:p-6 shadow-[0_0_60px_rgba(239,68,68,0.08)]"
        >
          <OptionPicker
            label="Site"
            options={SITE_OPTIONS}
            value={site}
            onChange={pick}
            accent={theme.accent}
            ring="focus:ring-red-500/20"
            arrow="text-red-300"
          />

          <div className="mt-5">
            <FieldLabel htmlFor="thumb-url" accent={theme.accent}>
              {ui.name} link
            </FieldLabel>
            <div className="relative">
              <FaLink className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" aria-hidden="true" />
              <input
                id="thumb-url"
                value={input}
                onChange={(e) => changeInput(e.target.value)}
                placeholder={ui.placeholder}
                inputMode="url"
                autoCapitalize="off"
                spellCheck={false}
                aria-invalid={Boolean(inputError)}
                aria-describedby="thumb-url-hint"
                className="input w-full h-14 bg-black/60 border-white/10 pl-11 text-white placeholder:text-slate-400 focus:border-red-400 focus:ring-2 focus:ring-red-500/20 focus:outline-none rounded-2xl"
              />
            </div>
            <p id="thumb-url-hint" className={`mt-2 pl-1 text-xs ${inputError ? 'text-rose-300' : 'text-slate-400'}`}>
              {inputError ? `${inputError} ${ui.hint}` : ui.hint}{' '}
              {!trimmed && (
                <button
                  type="button"
                  onClick={() => setInput(ui.example)}
                  className={`font-semibold underline-offset-4 hover:underline ${theme.accent}`}
                >
                  Try an example
                </button>
              )}
            </p>
          </div>

          {showYouTube && videoId && <YouTubeResult key={videoId} videoId={videoId} onRecent={setRecent} />}

          {shown?.status === 'loading' && (
            <div className="mt-8 flex flex-col items-center gap-3 rounded-2xl border border-white/10 px-6 py-12 text-center" role="status">
              <span className="h-8 w-8 animate-spin rounded-full border-2 border-white/15 border-t-red-400" aria-hidden="true" />
              <p className="text-sm text-slate-300">Getting the thumbnail from {SITE_UI[detected ?? site].name}…</p>
            </div>
          )}
          {shown?.status === 'done' && shown.result.status === 'ok' && <SiteResult result={shown.result} link={openLink(shown.url)} />}
          {shown && shown.status !== 'loading' && !(shown.status === 'done' && shown.result.status === 'ok') && (
            <div className="mt-8 rounded-2xl border border-rose-400/30 bg-rose-500/10 px-5 py-4 text-sm" role="alert">
              {shown.status === 'limited' && (
                <p className="text-slate-200">You’ve looked up a lot of links. Try again in {waitText(shown.retryAfterSec)}.</p>
              )}
              {shown.status === 'failed' && <p className="text-slate-200">Couldn’t fetch this one. Try again later.</p>}
              {shown.status === 'done' && shown.result.status === 'unsupported' && (
                <p className="text-slate-200">Links like this aren’t supported yet. {ui.hint}</p>
              )}
              {shown.status === 'done' && shown.result.status === 'not_found' && (
                <p className="text-slate-200">
                  Couldn’t find this {THUMBNAIL_SITE_NAMES[shown.result.site]} post. It may be private or deleted; check the link and try
                  again.
                </p>
              )}
              {shown.status === 'done' && shown.result.status === 'error' && (
                <p className="text-slate-200">Couldn’t fetch this one from {THUMBNAIL_SITE_NAMES[shown.result.site]}. Try again later.</p>
              )}
            </div>
          )}

          {!showYouTube && !shown && (
            <div className="mt-8 flex flex-col items-center gap-3 rounded-2xl border border-dashed border-white/15 px-6 py-12 text-center">
              <FaImage className="text-4xl text-slate-600" aria-hidden="true" />
              <p className="text-sm text-slate-400">The thumbnail shows up here as soon as you paste a link.</p>
            </div>
          )}
        </section>

        {/* Recent thumbnails (this browser), from every site */}
        <RecentPanel
          label="Recent thumbnails"
          emptyHint="Thumbnails you look up will show here for quick access."
          count={recent.length}
          onClear={clearRecent}
          accent={theme.accent}
          className="lg:[grid-area:side]"
        >
          <ul className="grid gap-2 sm:grid-cols-2 lg:grid-cols-1">
            {recent.map((r) => (
              <li key={r.link}>
                <RecentItem entry={r} current={r.link === currentLink} onOpen={() => changeInput(r.link)} />
              </li>
            ))}
          </ul>
        </RecentPanel>
      </div>

      <Faq accent={theme.accent} items={pageSite ? [...SITE_UI[pageSite].faq, ...GENERAL_FAQ] : [SITES_FAQ, ...GENERAL_FAQ]} />
    </>
  )
}

/** One Recent entry: YouTube keeps its own small thumbnail (straight from YouTube); every other site shows its logo, since their image links can expire. */
function RecentItem({ entry, current, onOpen }: { entry: RecentThumbnail; current: boolean; onOpen: () => void }) {
  const site = SITE_UI[entry.site]
  const Icon = site.icon
  return (
    <button
      type="button"
      onClick={onOpen}
      aria-current={current ? 'true' : undefined}
      className={`flex w-full items-center gap-3 rounded-2xl border p-2 text-left transition-colors ${
        current ? 'border-red-400/60 bg-red-500/10' : 'border-white/10 bg-white/5 hover:bg-white/10'
      }`}
    >
      {entry.site === 'youtube' ? (
        <img
          src={thumbUrl(entry.id, 'mqdefault')}
          alt=""
          loading="lazy"
          className="aspect-video w-24 shrink-0 rounded-xl bg-black object-cover"
        />
      ) : (
        <span className={`flex aspect-video w-24 shrink-0 items-center justify-center rounded-xl border ${site.tint}`} aria-hidden="true">
          <Icon className={`text-2xl ${site.text}`} />
        </span>
      )}
      <span className="min-w-0 flex-1">
        <span className="line-clamp-2 text-sm font-semibold text-white">{entry.title ?? `${site.name} post`}</span>
        <span className="mt-0.5 flex items-center gap-1.5 text-xs text-slate-400">
          <Icon className={`shrink-0 ${site.text}`} aria-label={site.name} role="img" />
          <span className="min-w-0 flex-1 truncate">{entry.author ?? site.name}</span>
          <span className="shrink-0">
            <TimeAgo iso={entry.at} />
          </span>
        </span>
      </span>
    </button>
  )
}
