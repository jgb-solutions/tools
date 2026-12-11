import { createFileRoute, useNavigate } from '@tanstack/react-router'
import { useEffect, useRef, useState } from 'react'
import {
  FaCheckCircle,
  FaCode,
  FaExclamationCircle,
  FaExclamationTriangle,
  FaHourglassHalf,
  FaInfoCircle,
  FaLink,
  FaSearch,
  FaShareAlt,
  FaSpinner,
  FaTimesCircle,
} from 'react-icons/fa'
import { TimeAgo } from '@/components/LocalTime'
import { PlatformPreviews } from '@/components/link-preview/PlatformPreviews'
import { Faq, FeatureGrid, FieldLabel, RecentPanel } from '@/components/tool/sections'
import { ToolPage } from '@/components/tool/ToolPage'
import { formatBytes } from '@jgb/core/image-compress'
import type { Issue } from '@jgb/core/link-meta'
import type { LinkPreviewResult, RecentLink, Verdict } from '@jgb/core/api'
import { rateLimitedFor, waitText } from '@jgb/core/rpc/errors'
import { checkLinkPreview, clearRecentLinks, getRecentLinks } from '@/server/tools.functions'

/** What the page shows: a check result, or that this visitor hit the rate limit. */
type Shown = LinkPreviewResult | { status: 'limited'; retryAfterSec: number }
import { useVisitorData } from '@/lib/use-visitor-data'
import { toolSeo } from '@/site'
import { toolById } from '@/tools'

export const Route = createFileRoute('/link-preview')({
  head: ({ match }) => toolSeo('link-preview', match.context.i18n.locale),
  // Shareable: /link-preview?url=https://example.com
  validateSearch: (s: Record<string, unknown>): { url?: string } =>
    typeof s.url === 'string' && s.url.trim() && s.url.length <= 2048 ? { url: s.url.trim() } : {},
  component: LinkPreviewPage,
})

const VERDICT: Record<Verdict, { label: string; icon: typeof FaCheckCircle; tone: string }> = {
  ok: { label: 'Looks great', icon: FaCheckCircle, tone: 'text-emerald-300' },
  warnings: { label: 'Works, with warnings', icon: FaExclamationTriangle, tone: 'text-amber-300' },
  error: { label: 'Needs fixing', icon: FaTimesCircle, tone: 'text-rose-300' },
}

const ISSUE_STYLE: Record<Issue['level'], { icon: typeof FaInfoCircle; tone: string; label: string }> = {
  error: { icon: FaTimesCircle, tone: 'text-rose-300', label: 'Problem' },
  warn: { icon: FaExclamationCircle, tone: 'text-amber-300', label: 'Warning' },
  info: { icon: FaInfoCircle, tone: 'text-sky-300', label: 'Tip' },
}

const host = (url: string) => {
  try {
    return new URL(url).host
  } catch {
    return url
  }
}

// This browser's recent links (device cookie), loaded once the static page opens.
const loadRecent = () => getRecentLinks()
const NO_LINKS: RecentLink[] = []

function LinkPreviewPage() {
  const { url: initial } = Route.useSearch()
  const navigate = useNavigate({ from: Route.fullPath })
  const theme = toolById('link-preview').theme
  const [input, setInput] = useState(initial ?? '')
  const [checking, setChecking] = useState(false)
  const [result, setResult] = useState<Shown | null>(null)
  const { data: recent = NO_LINKS, setData: setRecent } = useVisitorData(loadRecent, NO_LINKS)
  const inputRef = useRef<HTMLInputElement>(null)
  const autoRan = useRef(false)

  const run = async (target: string) => {
    const url = target.trim()
    if (!url) {
      inputRef.current?.focus()
      return
    }
    setInput(url)
    setChecking(true)
    setResult(null)
    navigate({ search: { url }, replace: true })
    try {
      const { result: r, recent: next } = await checkLinkPreview({ data: { url, remember: true } })
      setResult(r)
      if (next) setRecent(next)
    } catch (e) {
      const wait = rateLimitedFor(e)
      setResult(
        wait !== null
          ? { status: 'limited', retryAfterSec: wait }
          : { status: 'error', url, error: e instanceof Error ? e.message : 'Something went wrong.' },
      )
    } finally {
      setChecking(false)
    }
  }

  // A shared ?url= link checks right away.
  useEffect(() => {
    if (initial && !autoRan.current) {
      autoRan.current = true
      void run(initial)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const clearRecent = () => {
    setRecent([])
    clearRecentLinks().catch(() => {})
  }

  return (
    <ToolPage tool="link-preview">
      <div className="mx-auto max-w-6xl lg:grid lg:grid-cols-[minmax(0,1fr)_20rem] lg:gap-x-8 lg:[grid-template-areas:'card_side']">
        <section
          aria-label="Link preview"
          className="min-w-0 rounded-3xl border border-white/15 bg-slate-900/90 p-6 shadow-[0_0_60px_rgba(245,158,11,0.08)] md:p-6 lg:[grid-area:card]"
        >
          <form
            onSubmit={(e) => {
              e.preventDefault()
              void run(input)
            }}
          >
            <FieldLabel htmlFor="lp-url" accent={theme.accent}>
              Page link
            </FieldLabel>
            <div className="flex flex-col gap-3 sm:flex-row">
              <div className="relative flex-1">
                <FaLink className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" aria-hidden="true" />
                <input
                  id="lp-url"
                  ref={inputRef}
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  placeholder="https://your-site.com/page"
                  inputMode="url"
                  autoCapitalize="off"
                  spellCheck={false}
                  className="input h-14 w-full rounded-2xl border-white/10 bg-black/60 pl-11 text-white placeholder:text-slate-400 focus:border-amber-400 focus:outline-none focus:ring-2 focus:ring-amber-500/20"
                />
              </div>
              <button
                type="submit"
                disabled={checking}
                className="btn h-14 rounded-2xl border-0 bg-linear-to-r from-amber-500 to-orange-600 px-8 text-base font-bold text-white hover:from-amber-400 hover:to-orange-500"
              >
                {checking ? <FaSpinner className="animate-spin" aria-hidden="true" /> : <FaSearch aria-hidden="true" />} Check
              </button>
            </div>
          </form>

          <div aria-live="polite">
            {checking && (
              <div className="flex flex-col items-center py-14 text-center">
                <FaSpinner className="mb-4 animate-spin text-4xl text-amber-300" aria-hidden="true" />
                <p className="font-medium text-white">Fetching the page like WhatsApp and Facebook do…</p>
              </div>
            )}

            {!checking && !result && (
              <div className="mt-8 flex flex-col items-center gap-3 rounded-2xl border border-dashed border-white/15 px-6 py-12 text-center">
                <FaShareAlt className="text-4xl text-slate-600" aria-hidden="true" />
                <p className="text-sm text-slate-400">See how your link will look on WhatsApp, Facebook, X, LinkedIn and Google.</p>
              </div>
            )}

            {!checking && result?.status === 'limited' && (
              <div
                role="status"
                className="mt-8 flex flex-col items-center rounded-2xl border border-amber-500/20 bg-amber-500/10 px-4 py-8 text-center"
              >
                <FaHourglassHalf className="mb-3 text-3xl text-amber-300" aria-hidden="true" />
                <p className="text-xl font-bold text-amber-300">Slow down a little</p>
                <p className="text-slate-300">You've checked a lot of links. Try again in {waitText(result.retryAfterSec)}.</p>
              </div>
            )}

            {!checking && result?.status === 'error' && (
              <div className="mt-8 flex flex-col items-center rounded-2xl border border-rose-500/20 bg-rose-500/10 px-4 py-8 text-center">
                <FaTimesCircle className="mb-3 text-3xl text-rose-300" aria-hidden="true" />
                <p className="text-xl font-bold text-rose-300">Couldn't read that page</p>
                <p className="break-all text-slate-300">{result.error}</p>
              </div>
            )}

            {!checking && result?.status === 'ok' && <Report result={result} />}
          </div>
        </section>

        <RecentPanel
          label="Recent links"
          emptyHint="Links you check will show here."
          count={recent.length}
          onClear={clearRecent}
          accent={theme.accent}
          className="lg:[grid-area:side]"
        >
          <ul className="space-y-2">
            {recent.map((r) => {
              const v = VERDICT[r.verdict]
              return (
                <li key={r.url}>
                  <button
                    type="button"
                    onClick={() => void run(r.url)}
                    className="flex w-full items-start gap-3 rounded-2xl border border-white/10 bg-white/5 p-3 text-left transition-colors hover:bg-white/10"
                  >
                    <v.icon className={`mt-0.5 shrink-0 ${v.tone}`} aria-label={v.label} />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-semibold text-white">{r.title ?? host(r.url)}</span>
                      <span className="mt-0.5 flex justify-between gap-2 text-xs text-slate-400">
                        <span className="truncate">{host(r.url)}</span>
                        <TimeAgo iso={r.at} />
                      </span>
                    </span>
                  </button>
                </li>
              )
            })}
          </ul>
        </RecentPanel>
      </div>

      <div className="mx-auto max-w-6xl">
        <FeatureGrid
          accent={theme.accent}
          items={[
            { icon: FaShareAlt, label: '5 platforms', desc: 'WhatsApp, Facebook, X, LinkedIn, Google' },
            { icon: FaExclamationTriangle, label: 'Clear fixes', desc: 'What’s missing and why' },
            { icon: FaCode, label: 'All tags', desc: 'Every og: and twitter: tag' },
          ]}
        />
      </div>

      <Faq
        accent={theme.accent}
        items={[
          {
            q: 'How does it work?',
            a: 'We fetch your page the way social apps do, read its Open Graph (og:) and Twitter tags, download the share image to check its size, and draw close mock-ups of each app’s preview.',
          },
          {
            q: 'I fixed my tags but WhatsApp or Facebook still shows the old preview',
            a: 'Apps cache previews, sometimes for days. Facebook’s Sharing Debugger has a “Scrape again” button; for WhatsApp, adding a harmless ?v=2 to the link makes it look new.',
          },
          {
            q: 'What’s the best share image size?',
            a: '1200×630 pixels (about 1.91:1), JPEG or PNG, ideally under 300 KB so WhatsApp shows it large. Keep text away from the edges; some apps crop to a square.',
          },
          {
            q: 'What do you save?',
            a: 'The links you check (URL, title and result) are kept for this browser under Recent, tied to an anonymous cookie — no account. You can clear them anytime.',
          },
        ]}
      />
    </ToolPage>
  )
}

function Report({ result }: { result: Extract<LinkPreviewResult, { status: 'ok' }> }) {
  const v = VERDICT[result.verdict]
  const { meta, image } = result
  const counts = { error: 0, warn: 0, info: 0 }
  for (const i of result.issues) counts[i.level]++
  return (
    <div className="mt-8 space-y-8">
      {/* Verdict */}
      <div className="flex flex-wrap items-center gap-4 rounded-2xl border border-white/10 bg-white/5 p-4">
        <v.icon className={`text-3xl ${v.tone}`} aria-hidden="true" />
        <div className="min-w-0 flex-1">
          <p className={`text-lg font-bold ${v.tone}`}>{v.label}</p>
          <p className="truncate text-sm text-slate-300">
            HTTP {result.httpStatus} · {result.responseMs} ms
            {result.finalUrl !== result.url && <> · redirected to {host(result.finalUrl)}</>}
          </p>
        </div>
        <p className="text-sm text-slate-300">
          {counts.error} problem{counts.error === 1 ? '' : 's'} · {counts.warn} warning{counts.warn === 1 ? '' : 's'} · {counts.info} tip
          {counts.info === 1 ? '' : 's'}
        </p>
      </div>

      {/* Issues */}
      {result.issues.length > 0 && (
        <section aria-labelledby="lp-issues">
          <h2 id="lp-issues" className="mb-3 text-sm font-bold uppercase tracking-widest text-slate-200">
            What to fix
          </h2>
          <ul className="space-y-2">
            {result.issues.map((issue) => {
              const s = ISSUE_STYLE[issue.level]
              return (
                <li key={issue.message} className="flex items-start gap-3 rounded-xl bg-black/30 px-4 py-3 text-sm text-slate-100">
                  <s.icon className={`mt-0.5 shrink-0 ${s.tone}`} aria-label={s.label} />
                  <span>{issue.message}</span>
                </li>
              )
            })}
          </ul>
        </section>
      )}

      {/* Mock previews */}
      <section aria-labelledby="lp-previews">
        <h2 id="lp-previews" className="mb-4 text-sm font-bold uppercase tracking-widest text-slate-200">
          How it will look
        </h2>
        <PlatformPreviews meta={meta} finalUrl={result.finalUrl} />
      </section>

      {/* Details */}
      <section aria-labelledby="lp-details">
        <h2 id="lp-details" className="mb-3 text-sm font-bold uppercase tracking-widest text-slate-200">
          Details
        </h2>
        <dl className="divide-y divide-white/5 rounded-2xl border border-white/10 bg-black/30 text-sm">
          {[
            ['Title', meta.og.title ?? meta.title],
            ['Description', meta.og.description ?? meta.description],
            [
              'Image',
              image
                ? `${image.width && image.height ? `${image.width}×${image.height}` : 'Unknown size'}${image.bytes ? ` · ${formatBytes(image.bytes)}` : ''}${image.type ? ` · ${image.type}` : ''}`
                : null,
            ],
            ['Canonical', meta.canonical],
            ['Site name', meta.og.siteName],
            ['Language', meta.lang],
          ].map(([label, value]) => (
            <div key={label} className="grid gap-1 px-4 py-3 sm:grid-cols-[8rem_1fr]">
              <dt className="text-slate-400">{label}</dt>
              <dd className={`break-words ${value ? 'text-white' : 'text-slate-500'}`}>{value ?? 'Not set'}</dd>
            </div>
          ))}
        </dl>
        {meta.tags.length > 0 && (
          <details className="mt-4 rounded-2xl border border-white/10 bg-black/30">
            <summary className="cursor-pointer px-4 py-3 text-sm font-semibold text-slate-200">All share tags ({meta.tags.length})</summary>
            <table className="w-full table-fixed text-left text-xs">
              <tbody>
                {meta.tags.map((t, i) => (
                  <tr key={`${t.key}-${i}`} className="border-t border-white/5">
                    <th scope="row" className="w-40 px-4 py-2 align-top font-mono font-normal text-amber-200">
                      {t.key}
                    </th>
                    <td className="break-words px-4 py-2 font-mono text-slate-200">{t.value}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </details>
        )}
      </section>
    </div>
  )
}
