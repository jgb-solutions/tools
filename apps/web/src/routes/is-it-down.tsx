import { TimeAgo, timeAgo } from '@/components/LocalTime'
import { createFileRoute } from '@tanstack/react-router'
import { useRef, useState } from 'react'
import { FaBolt, FaSearch, FaGift, FaCheck, FaTimes, FaSpinner, FaServer, FaExclamationTriangle, FaHourglassHalf } from 'react-icons/fa'
import { Faq, FeatureGrid, FieldLabel, RecentPanel } from '@/components/tool/sections'
import { ToolPage } from '@/components/tool/ToolPage'
import { toolById } from '@/tools'
import { useVisitorData } from '@/lib/use-visitor-data'
import { toolSeo } from '@/site'
import type { CheckResult, DomainSummary, HistoryEntry } from '@jgb/core/api'
import { rateLimitedFor, waitText } from '@jgb/core/rpc/errors'
import { checkSite, clearCheckHistory, getCheckHistory } from '@/server/tools.functions'

/** What the page shows: a check result, or that this visitor hit the rate limit. */
type Shown = CheckResult | { status: 'limited'; retryAfterSec: number }

export const Route = createFileRoute('/is-it-down')({
  head: ({ match }) => toolSeo('is-it-down', match.context.i18n.locale),
  component: IsItDownPage,
})

function displayHost(url: string) {
  try {
    return new URL(url).host
  } catch {
    return url
  }
}

/** "Checked 42 times · 98% up · last down 3h ago" — global stats for the domain across all users. */
function DomainLine({ summary }: { summary?: DomainSummary }) {
  if (!summary || summary.checks < 2) return null
  const parts = [`Checked ${summary.checks.toLocaleString('en-US')} times`, `${summary.upPercent}% up`]
  if (summary.lastDownAt) parts.push(`last down ${timeAgo(summary.lastDownAt)}`)
  return <p className="mt-4 text-sm font-medium text-slate-300">{parts.join(' · ')}</p>
}

// This browser's history (device cookie), loaded once the static page opens; failures mean none.
const loadHistory = () => getCheckHistory()
const NO_HISTORY: HistoryEntry[] = []

function IsItDownPage() {
  const [url, setUrl] = useState('')
  const [checking, setChecking] = useState(false)
  const [result, setResult] = useState<Shown | null>(null)
  const { data: history = NO_HISTORY, setData: setHistory } = useVisitorData(loadHistory, NO_HISTORY)
  const inputRef = useRef<HTMLInputElement | null>(null)

  const refreshHistory = () =>
    getCheckHistory()
      .then(setHistory)
      .catch(() => {})

  const runCheck = async (target: string) => {
    if (!target.trim()) {
      inputRef.current?.focus()
      return
    }
    setUrl(target)
    setChecking(true)
    setResult(null)
    try {
      setResult(await checkSite({ data: { url: target, remember: true } }))
      refreshHistory()
    } catch (e) {
      const wait = rateLimitedFor(e)
      setResult(
        wait !== null
          ? { status: 'limited', retryAfterSec: wait }
          : { status: 'unreachable', url: target, error: e instanceof Error ? e.message : 'Something went wrong.', responseMs: 0 },
      )
    } finally {
      setChecking(false)
    }
  }

  const clearHistory = () => {
    setHistory([])
    clearCheckHistory().catch(() => {})
  }

  const getStatusDisplay = () => {
    if (checking) {
      return (
        <div className="flex flex-col items-center justify-center py-10 animate-pulse">
          <FaSpinner className="text-4xl text-cyan-400 animate-spin mb-4" />
          <span className="text-white text-lg font-medium">Pinging server...</span>
        </div>
      )
    }
    if (!result) return null

    if (result.status === 'limited') {
      const wait = waitText(result.retryAfterSec)
      return (
        <div className="py-8 bg-amber-500/10 rounded-2xl border border-amber-500/20 animate-in" role="status">
          <div className="flex flex-col items-center justify-center text-center px-4">
            <div className="w-16 h-16 rounded-full bg-amber-500 flex items-center justify-center mb-4 shadow-lg shadow-amber-500/30">
              <FaHourglassHalf className="text-2xl text-white" />
            </div>
            <p className="text-amber-300 text-2xl font-bold mb-1">Slow down a little</p>
            <p className="text-slate-300 font-medium">You've run a lot of checks. Try again in {wait}.</p>
          </div>
        </div>
      )
    }

    if (result.status === 'unreachable') {
      return (
        <div className="py-8 bg-red-500/10 rounded-2xl border border-red-500/20 animate-in">
          <div className="flex flex-col items-center justify-center text-center px-4">
            <div className="w-16 h-16 rounded-full bg-red-500 flex items-center justify-center mb-4 shadow-lg shadow-red-500/30">
              <FaTimes className="text-2xl text-white" />
            </div>
            <p className="text-red-400 text-2xl font-bold mb-1">Can't reach it</p>
            <p className="text-slate-300 font-medium break-all">{result.error}</p>
            <DomainLine summary={result.domain} />
          </div>
        </div>
      )
    }

    const up = result.status === 'up'
    const tone = up
      ? { box: 'bg-emerald-500/10 border-emerald-500/20', dot: 'bg-emerald-500 shadow-emerald-500/30', text: 'text-emerald-400' }
      : { box: 'bg-amber-500/10 border-amber-500/20', dot: 'bg-amber-500 shadow-amber-500/30', text: 'text-amber-400' }
    const redirected = result.finalUrl !== result.url

    return (
      <div className={`py-8 rounded-2xl border animate-in ${tone.box}`}>
        <div className="flex flex-col items-center justify-center text-center px-4">
          <div className={`w-16 h-16 rounded-full flex items-center justify-center mb-4 shadow-lg ${tone.dot}`}>
            {up ? <FaCheck className="text-2xl text-white" /> : <FaExclamationTriangle className="text-2xl text-white" />}
          </div>
          <p className={`text-2xl font-bold mb-1 ${tone.text}`}>{up ? "It's UP!" : 'Server error'}</p>
          <p className="text-slate-300 font-medium">
            {up ? "It's just you. The site responded to our servers." : 'The server answered, but with an error.'}
          </p>
          <dl className="grid grid-cols-2 gap-3 mt-6 w-full max-w-xs text-left">
            <div className="rounded-xl bg-black/30 px-3 py-2">
              <dt className="text-[10px] font-bold uppercase tracking-widest text-slate-400">HTTP</dt>
              <dd className="font-mono text-white">{result.httpStatus}</dd>
            </div>
            <div className="rounded-xl bg-black/30 px-3 py-2">
              <dt className="text-[10px] font-bold uppercase tracking-widest text-slate-400">Response</dt>
              <dd className="font-mono text-white">{result.responseMs} ms</dd>
            </div>
            {redirected && (
              <div className="col-span-2 rounded-xl bg-black/30 px-3 py-2">
                <dt className="text-[10px] font-bold uppercase tracking-widest text-slate-400">Redirected to</dt>
                <dd className="font-mono text-white text-sm break-all">{result.finalUrl}</dd>
              </div>
            )}
          </dl>
          <DomainLine summary={result.domain} />
        </div>
      </div>
    )
  }

  const theme = toolById('is-it-down').theme

  return (
    <ToolPage tool="is-it-down">
      {/* Checker on the left, recent checks on the right (desktop); stacked on mobile. */}
      <div className="mx-auto max-w-lg lg:grid lg:max-w-none lg:grid-cols-[32rem_20rem] lg:justify-center lg:gap-x-8 lg:[grid-template-areas:'card_side'_'rest_side']">
        <div className="relative overflow-hidden rounded-3xl border border-white/15 bg-slate-900/90 p-6 shadow-[0_0_60px_rgba(6,182,212,0.1)] backdrop-blur-2xl md:p-6 lg:[grid-area:card]">
          <form
            onSubmit={(e) => {
              e.preventDefault()
              runCheck(url)
            }}
            className="relative z-10 space-y-6 md:space-y-8"
          >
            <div>
              <FieldLabel htmlFor="site-url" accent={theme.accent}>
                Target URL
              </FieldLabel>
              <div className="relative">
                <input
                  id="site-url"
                  ref={inputRef}
                  type="text"
                  aria-label="Website URL"
                  value={url}
                  onChange={(e) => setUrl(e.target.value)}
                  placeholder="example.com"
                  inputMode="url"
                  autoComplete="url"
                  autoCapitalize="off"
                  spellCheck={false}
                  className="input h-14 w-full rounded-2xl border-white/10 bg-black/60 pl-14 font-mono text-lg tracking-wide text-white transition-all placeholder:text-slate-400 focus:border-cyan-500 focus:outline-none focus:ring-2 focus:ring-cyan-500/20"
                />
                <div className="absolute left-0 top-0 flex h-full w-12 items-center justify-center border-r border-white/10">
                  <FaServer className="text-lg text-cyan-500 opacity-60" aria-hidden="true" />
                </div>
              </div>
            </div>

            <button
              type="submit"
              disabled={checking}
              className="btn group mt-2 h-16 w-full rounded-2xl border-0 bg-linear-to-r from-cyan-600 to-blue-700 text-lg font-bold text-white shadow-lg shadow-cyan-500/30 transition-all hover:scale-[1.02] hover:from-cyan-500 hover:to-blue-600 active:scale-[0.98] disabled:opacity-70 md:text-xl"
            >
              <span className="flex items-center gap-3">
                <FaSearch className="text-xl transition-transform group-hover:scale-110 md:text-2xl" aria-hidden="true" />
                {checking ? 'Pinging...' : 'Check Status'}
              </span>
            </button>
          </form>

          {(checking || result) && <div className="relative z-10 mt-8 border-t border-white/15 pt-8">{getStatusDisplay()}</div>}
        </div>

        <RecentPanel
          label="Recent checks"
          emptyHint="Sites you check will show up here for one-click rechecks."
          count={history.length}
          onClear={clearHistory}
          accent={theme.accent}
          className="lg:[grid-area:side]"
        >
          <ul className="space-y-2">
            {history.map((h) => (
              <li key={h.url}>
                <button
                  type="button"
                  onClick={() => runCheck(h.url)}
                  disabled={checking}
                  className="flex w-full items-center gap-3 rounded-2xl border border-white/10 bg-white/8 px-4 py-3 text-left transition-colors hover:bg-white/12"
                >
                  <span
                    className={`h-2.5 w-2.5 shrink-0 rounded-full ${h.status === 'up' ? 'bg-emerald-500' : h.status === 'down' ? 'bg-amber-500' : 'bg-red-500'}`}
                    aria-hidden="true"
                  />
                  <span className="flex-1 truncate font-mono text-sm text-slate-200">{displayHost(h.url)}</span>
                  <span className="shrink-0 text-xs text-slate-400">
                    <TimeAgo iso={h.checkedAt} />
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </RecentPanel>

        <div className="lg:[grid-area:rest]">
          <FeatureGrid
            accent={theme.accent}
            items={[
              { icon: FaBolt, label: 'Fast', desc: 'Instant result' },
              { icon: FaSearch, label: 'Accurate', desc: 'Checked from our server' },
              { icon: FaGift, label: 'Free', desc: 'No sign-up required' },
            ]}
          />
        </div>
      </div>

      <Faq
        accent={theme.accent}
        items={[
          {
            q: 'How does this work?',
            a: 'We request the page from our server and report the HTTP status and response time, following redirects. Your recent checks are saved for this browser; no account needed.',
          },
          {
            q: 'What do you log?',
            a: 'The domain you check and your approximate location (country/region), to understand usage. We never store your IP address.',
          },
          {
            q: 'Why might a working site show as down?',
            a: 'Some sites block automated checks or are only reachable from certain countries.',
          },
          {
            q: 'Is this service free?',
            a: 'Yes — free with no sign-up required. To keep it fast for everyone there’s a fair-use limit of 20 checks a minute.',
          },
        ]}
      />
    </ToolPage>
  )
}
