import { createFileRoute } from '@tanstack/react-router'
import { type ReactNode, useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { FaBolt, FaCheck, FaCopy, FaEraser, FaGlobeAmericas, FaLock, FaMagic, FaRedo, FaUserSecret } from 'react-icons/fa'
import { Faq, FeatureGrid } from '@/components/tool/sections'
import { ToolPage } from '@/components/tool/ToolPage'
import {
  applyAll,
  applySuggestion,
  countByGroup,
  DIALECTS,
  type DialectId,
  ignoreKey,
  isDialect,
  type IssueGroup,
  type Linter,
  MAX_PROOFREAD_CHARS,
  messageParts,
  PROOFREAD_EXAMPLE,
  type ProofIssue,
  type ProofSuggestion,
  shiftIssues,
  suggestionLabel,
} from '@jgb/core/proofread'
import { track } from '@/lib/track'
import { toolSeo } from '@/site'
import { toolById } from '@/tools'

export const Route = createFileRoute('/proofreader')({
  head: ({ match }) => toolSeo('proofreader', match.context.i18n.locale),
  component: ProofreaderPage,
})

/** Each kind of mistake keeps one colour: the underline, the dot and the count. */
const GROUP_STYLE: Record<IssueGroup, { line: string; dot: string; tint: string; text: string }> = {
  spelling: { line: '#fb7185', dot: 'bg-rose-400', tint: 'rgba(251,113,133,0.28)', text: 'text-rose-300' },
  grammar: { line: '#38bdf8', dot: 'bg-sky-400', tint: 'rgba(56,189,248,0.28)', text: 'text-sky-300' },
  punctuation: { line: '#fbbf24', dot: 'bg-amber-400', tint: 'rgba(251,191,36,0.28)', text: 'text-amber-300' },
  style: { line: '#a78bfa', dot: 'bg-violet-400', tint: 'rgba(167,139,250,0.28)', text: 'text-violet-300' },
}

const DIALECT_KEY = 'proofreader-dialect'
/** Wait this long after the last key press before checking again. */
const CHECK_DELAY_MS = 400
/** The list shows this many issues at most; the rest appear as earlier ones are fixed. */
const MAX_LISTED = 150

type Engine = { state: 'idle' } | { state: 'loading'; progress: number } | { state: 'ready' } | { state: 'error' }

/** The visitor's own English, from the browser's languages, when they haven't picked one. */
function guessDialect(): DialectId {
  for (const lang of navigator.languages ?? [navigator.language]) {
    const region = lang.toLowerCase().split('-')[1]
    if (!lang.toLowerCase().startsWith('en') || !region) continue
    if (region === 'gb' || region === 'ie' || region === 'nz') return 'british'
    if (region === 'au') return 'australian'
    if (region === 'ca') return 'canadian'
    if (region === 'in') return 'indian'
    if (region === 'us') return 'american'
  }
  return 'american'
}

/** The text behind the box, with every issue underlined in its colour. Same layout as the box. */
function Highlights({ text, issues, active }: { text: string; issues: ProofIssue[]; active: ProofIssue | null }) {
  const parts: ReactNode[] = []
  let at = 0
  for (const [i, issue] of issues.entries()) {
    if (issue.start < at) continue
    parts.push(text.slice(at, issue.start))
    const style = GROUP_STYLE[issue.group]
    parts.push(
      <mark
        key={i}
        className="rounded-xs bg-transparent text-transparent"
        style={{
          textDecorationLine: 'underline',
          textDecorationStyle: 'wavy',
          textDecorationColor: style.line,
          textDecorationThickness: '1.5px',
          textUnderlineOffset: '4px',
          textDecorationSkipInk: 'none',
          backgroundColor: issue === active ? style.tint : undefined,
        }}
      >
        {text.slice(issue.start, issue.end)}
      </mark>,
    )
    at = issue.end
  }
  // A trailing line break needs something after it, or the last line collapses.
  parts.push(`${text.slice(at)}\n`)
  return <>{parts}</>
}

function Message({ message }: { message: string }) {
  return (
    <>
      {messageParts(message).map((p, i) =>
        p.quoted ? (
          <strong key={i} className="font-semibold text-white">
            {p.text}
          </strong>
        ) : (
          <span key={i}>{p.text}</span>
        ),
      )}
    </>
  )
}

function ProofreaderPage() {
  const theme = toolById('proofreader').theme
  const [text, setText] = useState('')
  const [dialect, setDialect] = useState<DialectId>('american')
  const [engine, setEngine] = useState<Engine>({ state: 'idle' })
  const [issues, setIssues] = useState<ProofIssue[]>([])
  /** The last text sent through the checker (no need to check it again). */
  const [checkedText, setCheckedText] = useState<string | null>(null)
  /** The text the issues line up with: underlines and fixes only apply while it is the text shown. */
  const [issuesText, setIssuesText] = useState('')
  const [ignored, setIgnored] = useState<ReadonlySet<string>>(new Set())
  const [active, setActive] = useState<ProofIssue | null>(null)
  const [copied, setCopied] = useState(false)

  const linter = useRef<Linter | null>(null)
  const loading = useRef<Promise<Linter | null> | null>(null)
  const dialectRef = useRef(dialect)
  const box = useRef<HTMLTextAreaElement>(null)
  const backdrop = useRef<HTMLDivElement>(null)
  const panel = useRef<HTMLDivElement>(null)
  const checkCounted = useRef(false)

  // The saved English, or the browser's own; after mount, since neither exists during prerendering.
  useEffect(() => {
    const saved = localStorage.getItem(DIALECT_KEY)
    const initial = isDialect(saved) ? saved : guessDialect()
    dialectRef.current = initial
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setDialect(initial)
    return () => linter.current?.dispose()
  }, [])

  /** Downloads and starts the checker the first time it's needed (focus, typing or the example). */
  const ensureEngine = useCallback((): Promise<Linter | null> => {
    if (linter.current) return Promise.resolve(linter.current)
    if (loading.current) return loading.current
    setEngine({ state: 'loading', progress: 0 })
    loading.current = import('@/lib/proofreader/proofreader')
      .then(({ createProofreader }) => createProofreader(dialectRef.current, (progress) => setEngine({ state: 'loading', progress })))
      .then((l) => {
        linter.current = l
        setEngine({ state: 'ready' })
        return l
      })
      .catch(() => {
        loading.current = null
        setEngine({ state: 'error' })
        return null
      })
    return loading.current
  }, [])

  // Check the text a moment after the last change. A newer text always wins over an older answer.
  const latest = useRef(text)
  useEffect(() => {
    latest.current = text
  }, [text])
  useEffect(() => {
    if (engine.state !== 'ready' || !linter.current) return
    if (!text.trim() || text.length > MAX_PROOFREAD_CHARS || text === checkedText) return
    const l = linter.current
    const timer = setTimeout(() => {
      l.lint(text)
        .then((found) => {
          if (latest.current !== text) return
          setIssues(found)
          setCheckedText(text)
          setIssuesText(text)
          if (!checkCounted.current) {
            checkCounted.current = true
            track('proofreader', 'check')
          }
        })
        .catch(() => {})
    }, CHECK_DELAY_MS)
    return () => clearTimeout(timer)
  }, [text, checkedText, engine.state, dialect])

  const tooLong = text.length > MAX_PROOFREAD_CHARS
  // Nothing to check (empty or too long): no issues, and nothing waiting.
  const idle = !text.trim() || tooLong
  const visible = useMemo(() => (idle ? [] : issues.filter((i) => !ignored.has(ignoreKey(i)))), [idle, issues, ignored])
  const listed = visible.slice(0, MAX_LISTED)
  const fixable = visible.filter((i) => i.suggestions.length > 0).length
  const aligned = idle || issuesText === text
  const upToDate = idle || (aligned && checkedText === text)

  const changeText = (next: string) => {
    setText(next)
    setCopied(false)
    void ensureEngine()
  }

  const changeDialect = (next: DialectId) => {
    dialectRef.current = next
    setDialect(next)
    localStorage.setItem(DIALECT_KEY, next)
    setCheckedText(null)
    void linter.current?.setDialect(next)
  }

  const fix = (issue: ProofIssue, suggestion: ProofSuggestion) => {
    const next = applySuggestion(text, issue, suggestion)
    // Move the other underlines at once; the next check confirms them.
    setIssues(shiftIssues(visible, issue, suggestion))
    setIssuesText(next)
    setText(next)
    setActive(null)
    track('proofreader', 'fix', issue.group)
  }

  const fixAll = () => {
    const result = applyAll(text, visible)
    if (result.fixed === 0) return
    setIssues([])
    setIssuesText(result.text)
    setText(result.text)
    setActive(null)
    track('proofreader', 'fix_all')
  }

  const ignore = (issue: ProofIssue) => {
    setIgnored((prev) => new Set(prev).add(ignoreKey(issue)))
    setActive(null)
  }

  const copy = async () => {
    if (!text) return
    try {
      await navigator.clipboard.writeText(text)
      setCopied(true)
      setTimeout(() => setCopied(false), 1500)
      track('proofreader', 'copy')
    } catch {
      // Clipboard blocked: the text is still selectable.
    }
  }

  const clear = () => {
    setText('')
    setIssues([])
    setCheckedText('')
    setIssuesText('')
    setIgnored(new Set())
    setActive(null)
    box.current?.focus()
  }

  const tryExample = () => {
    changeText(PROOFREAD_EXAMPLE)
    setIgnored(new Set())
  }

  /** Selects an issue's words in the box (from its card). */
  const select = (issue: ProofIssue) => {
    setActive(issue)
    const el = box.current
    if (!el) return
    el.focus({ preventScroll: true })
    el.setSelectionRange(issue.start, issue.end)
  }

  /** Tapping or moving into an underlined word shows its card. */
  const followCaret = () => {
    const el = box.current
    if (!el || !aligned) return
    const at = el.selectionStart
    const hit = visible.find((i) => at >= i.start && at <= i.end) ?? null
    setActive(hit)
    if (hit && window.matchMedia('(min-width: 1024px)').matches) {
      panel.current?.querySelector(`[data-issue="${hit.start}"]`)?.scrollIntoView({ block: 'nearest', behavior: 'smooth' })
    }
  }

  const syncScroll = () => {
    if (backdrop.current && box.current) backdrop.current.scrollTop = box.current.scrollTop
  }

  // Both layers must lay text out identically (font, padding, wrapping, scrollbar space).
  const layer = 'px-5 py-4 text-base leading-7 whitespace-pre-wrap break-words [overflow-wrap:anywhere] [scrollbar-gutter:stable]'
  const counts = countByGroup(visible)
  const words = text.trim() ? text.trim().split(/\s+/).length : 0

  let status: ReactNode
  if (tooLong) status = `Texts up to ${MAX_PROOFREAD_CHARS.toLocaleString('en-US')} characters are checked. Shorten it to check it.`
  else if (engine.state === 'error') status = 'The checker couldn’t load.'
  else if (!text.trim()) status = 'Checks English as you type.'
  else if (engine.state !== 'ready' || !upToDate) status = 'Checking…'
  else if (visible.length === 0) status = 'No mistakes found.'
  else status = `${visible.length} ${visible.length === 1 ? 'suggestion' : 'suggestions'}`

  return (
    <ToolPage tool="proofreader">
      <div className="mx-auto max-w-6xl lg:grid lg:grid-cols-[minmax(0,1fr)_22rem] lg:items-start lg:gap-6">
        <section
          aria-label="Proofreader"
          className="rounded-[2rem] border border-white/15 bg-slate-900/90 p-4 shadow-[0_0_60px_rgba(20,184,166,0.08)] sm:p-6 md:p-7"
        >
          <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
            <label htmlFor="proof-text" className={`text-sm font-bold ${theme.accent}`}>
              Your English text
            </label>
            <label className="flex items-center gap-2 text-sm text-slate-300">
              <FaGlobeAmericas aria-hidden="true" className="text-teal-300" />
              <span className="sr-only">English variant</span>
              <select
                value={dialect}
                onChange={(e) => isDialect(e.target.value) && changeDialect(e.target.value)}
                className="select h-9 w-auto cursor-pointer text-sm"
              >
                {DIALECTS.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.label}
                  </option>
                ))}
              </select>
            </label>
          </div>

          {engine.state === 'loading' && (
            <div className="mb-3" role="status">
              <p className="mb-1.5 text-sm text-slate-200">Loading the checker (about 7 MB, first time only)…</p>
              <div
                role="progressbar"
                aria-label="Loading the checker"
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={Math.round(engine.progress * 100)}
                className="h-1.5 overflow-hidden rounded-full bg-white/10"
              >
                <div
                  className="h-full rounded-full bg-teal-400 transition-[width] duration-200"
                  style={{ width: `${engine.progress * 100}%` }}
                />
              </div>
            </div>
          )}
          {engine.state === 'error' && (
            <div
              className="mb-3 flex flex-wrap items-center gap-3 rounded-xl border border-rose-400/30 bg-rose-500/10 px-4 py-3 text-sm text-rose-100"
              role="alert"
            >
              The checker couldn’t load. Check your connection and try again.
              <button
                type="button"
                onClick={() => void ensureEngine()}
                className="btn btn-sm border border-white/20 bg-transparent text-white hover:bg-white/10"
              >
                <FaRedo aria-hidden="true" /> Try again
              </button>
            </div>
          )}

          <div className="relative overflow-hidden rounded-2xl border border-white/15 bg-black/40 focus-within:border-teal-300/70">
            <div
              ref={backdrop}
              aria-hidden="true"
              className={`pointer-events-none absolute inset-0 overflow-hidden text-transparent ${layer}`}
            >
              {aligned ? <Highlights text={text} issues={visible} active={active} /> : `${text}\n`}
            </div>
            <textarea
              ref={box}
              id="proof-text"
              value={text}
              onChange={(e) => changeText(e.target.value)}
              onFocus={() => void ensureEngine()}
              onScroll={syncScroll}
              onClick={followCaret}
              onKeyUp={followCaret}
              rows={12}
              placeholder="Type or paste your text here…"
              spellCheck={false}
              autoCorrect="off"
              autoCapitalize="sentences"
              aria-describedby="proof-status"
              className={`relative block min-h-72 w-full resize-y overflow-y-auto bg-transparent text-slate-50 caret-teal-300 outline-none placeholder:text-slate-500 ${layer}`}
            />
          </div>

          <div className="mt-3 flex flex-wrap items-center justify-between gap-x-4 gap-y-2 text-sm">
            <p id="proof-status" aria-live="polite" className="text-slate-300">
              {status}
            </p>
            <p className="tabular-nums text-slate-400">
              {words.toLocaleString('en-US')} {words === 1 ? 'word' : 'words'}
            </p>
          </div>

          <div className="mt-4 flex flex-wrap gap-2">
            {text ? (
              <>
                <button
                  type="button"
                  onClick={copy}
                  className="btn flex-1 border-0 bg-linear-to-r from-teal-600 to-teal-800 text-white hover:from-teal-500 hover:to-teal-700"
                >
                  {copied ? <FaCheck aria-hidden="true" /> : <FaCopy aria-hidden="true" />} {copied ? 'Copied!' : 'Copy text'}
                </button>
                <button type="button" onClick={clear} className="btn border border-white/15 bg-transparent text-white hover:bg-white/10">
                  <FaEraser aria-hidden="true" /> Clear
                </button>
              </>
            ) : (
              <button
                type="button"
                onClick={tryExample}
                className="btn flex-1 border border-teal-300/30 bg-teal-500/10 text-teal-100 hover:bg-teal-500/20"
              >
                <FaMagic aria-hidden="true" /> Try an example
              </button>
            )}
          </div>

          <p className="mt-5 flex items-center justify-center gap-2 text-center text-xs font-medium text-slate-300">
            <FaLock className="shrink-0 text-teal-400" aria-hidden="true" /> Checked on your device — never sent or stored
          </p>
        </section>

        <aside
          aria-label="Suggestions"
          className="mt-6 rounded-[2rem] border border-white/15 bg-slate-900/90 p-4 sm:p-5 lg:sticky lg:top-6 lg:mt-0"
        >
          <div className="flex items-center justify-between gap-3">
            <h2 className="text-base font-bold text-white">Suggestions</h2>
            <button
              type="button"
              onClick={fixAll}
              disabled={!aligned || fixable === 0}
              className="btn btn-sm border-0 bg-teal-500 font-bold text-slate-950 hover:bg-teal-400"
            >
              <FaMagic aria-hidden="true" /> Fix all{fixable > 0 && aligned ? ` (${fixable})` : ''}
            </button>
          </div>

          {counts.length > 0 && (
            <ul aria-label="Mistakes by kind" className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-300">
              {counts.map((c) => (
                <li key={c.id} className="flex items-center gap-1.5">
                  <span className={`size-2 rounded-full ${GROUP_STYLE[c.id].dot}`} aria-hidden="true" />
                  {c.label} <span className="font-bold tabular-nums text-white">{c.count}</span>
                </li>
              ))}
            </ul>
          )}

          <div ref={panel} className="mt-4 space-y-3 lg:max-h-[calc(100vh-12rem)] lg:overflow-y-auto lg:pr-1">
            {listed.length === 0 ? (
              <p className="rounded-2xl border border-dashed border-white/15 px-4 py-8 text-center text-sm text-slate-300">
                {text.trim() && upToDate && engine.state === 'ready' && !tooLong
                  ? 'Nothing to fix. Your text looks good.'
                  : 'Spelling, grammar, punctuation and style suggestions appear here.'}
              </p>
            ) : (
              listed.map((issue) => {
                const style = GROUP_STYLE[issue.group]
                const isActive = active === issue
                return (
                  <article
                    key={`${issue.start}-${issue.end}-${issue.message}`}
                    data-issue={issue.start}
                    onMouseEnter={() => setActive(issue)}
                    onMouseLeave={() => setActive((a) => (a === issue ? null : a))}
                    className={`rounded-2xl border bg-black/30 p-3.5 transition-colors ${isActive ? 'border-white/40' : 'border-white/10'}`}
                  >
                    <button
                      type="button"
                      onClick={() => select(issue)}
                      className="flex w-full cursor-pointer items-start gap-2 text-left"
                      aria-label={`Show “${issue.problem}” in the text`}
                    >
                      <span className={`mt-1.5 size-2 shrink-0 rounded-full ${style.dot}`} aria-hidden="true" />
                      <span className="min-w-0">
                        <span className={`block text-xs font-bold ${style.text}`}>
                          {issue.group[0].toUpperCase() + issue.group.slice(1)}
                        </span>
                        <span className="mt-0.5 block text-sm leading-snug text-slate-200">
                          <Message message={issue.message} />
                        </span>
                      </span>
                    </button>
                    <div className="mt-3 flex flex-wrap items-center gap-2 pl-4">
                      {issue.suggestions.slice(0, 3).map((s, i) => (
                        <button
                          key={i}
                          type="button"
                          onClick={() => fix(issue, s)}
                          disabled={!aligned}
                          className="max-w-full cursor-pointer truncate rounded-lg bg-teal-500/15 px-2.5 py-1 text-sm font-semibold text-teal-100 ring-1 ring-teal-300/30 hover:bg-teal-500/30 disabled:cursor-wait disabled:opacity-60"
                        >
                          {suggestionLabel(issue, s)}
                        </button>
                      ))}
                      <button
                        type="button"
                        onClick={() => ignore(issue)}
                        className="cursor-pointer rounded-lg px-2 py-1 text-sm text-slate-400 hover:bg-white/10 hover:text-white"
                      >
                        Ignore
                      </button>
                    </div>
                  </article>
                )
              })
            )}
            {visible.length > MAX_LISTED && (
              <p className="text-center text-xs text-slate-400">Showing the first {MAX_LISTED}. Fix some to see the rest.</p>
            )}
          </div>
        </aside>
      </div>

      <div className="mx-auto max-w-3xl">
        <FeatureGrid
          accent={theme.accent}
          items={[
            { icon: FaBolt, label: 'As you type', desc: 'Fix each mistake in one tap' },
            { icon: FaUserSecret, label: 'Private', desc: 'Checked on your device' },
            { icon: FaCopy, label: 'Unlimited', desc: 'Free, no sign-up required' },
          ]}
        />
      </div>

      <Faq
        accent={theme.accent}
        items={[
          {
            q: 'Is my text sent anywhere?',
            a: 'No. The checker runs in your browser, on your device. Your text is not uploaded, saved or shared, and it is gone when you close or reload the page. The checker itself is downloaded once from our own site (about 7 MB) and your browser keeps it for next time.',
          },
          {
            q: 'Which languages does it check?',
            a: 'English only, for now. Choose American, British, Australian, Canadian or Indian English so that spellings like “color” and “colour” are each treated as correct where they belong.',
          },
          {
            q: 'What do the colours mean?',
            a: 'Red is spelling, blue is grammar, amber is punctuation and capital letters, and violet is style: wordy phrases, repeated words and similar.',
          },
          {
            q: 'Why is a correct word underlined?',
            a: 'Names, brands and rare or technical words may not be in the checker’s dictionary. Tap “Ignore” to hide that suggestion and every other one like it.',
          },
          {
            q: 'Is there a limit?',
            a: `You can check texts of up to ${MAX_PROOFREAD_CHARS.toLocaleString('en-US')} characters (about 15,000 words) at a time, as often as you like.`,
          },
        ]}
      />
    </ToolPage>
  )
}
