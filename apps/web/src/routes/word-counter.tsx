import { createFileRoute } from '@tanstack/react-router'
import { useDeferredValue, useMemo, useState } from 'react'
import { FaBolt, FaCheck, FaCopy, FaEraser, FaLock, FaUserSecret } from 'react-icons/fa'
import { Faq, FeatureGrid, FieldLabel } from '@/components/tool/sections'
import { ToolPage } from '@/components/tool/ToolPage'
import { analyzeText, formatDuration, READING_WPM, SPEAKING_WPM } from '@jgb/core/word-count'
import { track } from '@/lib/track'
import { toolSeo } from '@/site'
import { toolById } from '@/tools'

export const Route = createFileRoute('/word-counter')({
  head: ({ match }) => toolSeo('word-counter', match.context.i18n.locale),
  component: WordCounterPage,
})

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-2xl border border-white/10 bg-black/40 px-4 py-3">
      <dt className="text-xs font-bold uppercase tracking-wider text-slate-300">{label}</dt>
      <dd className="mt-1 text-2xl font-black tabular-nums text-white">{value}</dd>
    </div>
  )
}

function WordCounterPage() {
  const theme = toolById('word-counter').theme
  const [text, setText] = useState('')
  const [copied, setCopied] = useState(false)

  // Counting a long text on every key press must never make typing lag: the box updates at once and
  // the numbers follow when the browser has a moment.
  const deferred = useDeferredValue(text)
  const a = useMemo(() => analyzeText(deferred), [deferred])
  const n = (v: number) => v.toLocaleString('en-US')

  const copy = async () => {
    if (!text) return
    try {
      await navigator.clipboard.writeText(text)
      setCopied(true)
      setTimeout(() => setCopied(false), 1500)
      track('word-counter', 'copy')
    } catch {
      // Clipboard blocked: the text is still selectable.
    }
  }

  const clear = () => {
    if (!text) return
    setText('')
    setCopied(false)
    track('word-counter', 'clear')
  }

  return (
    <ToolPage tool="word-counter">
      <div className="mx-auto max-w-3xl">
        <section
          aria-label="Word counter"
          className="rounded-[2rem] border border-white/15 bg-slate-900/90 p-6 shadow-[0_0_60px_rgba(132,204,22,0.08)] md:p-8"
        >
          <FieldLabel htmlFor="wc-text" accent={theme.accent}>
            Your text
          </FieldLabel>
          <textarea
            id="wc-text"
            value={text}
            onChange={(e) => setText(e.target.value)}
            rows={10}
            placeholder="Type or paste your text here…"
            spellCheck
            className="textarea min-h-64 w-full resize-y px-5 py-4 text-base"
          />
          <div className="mt-3 flex gap-2">
            <button
              type="button"
              onClick={copy}
              disabled={!text}
              className="btn flex-1 border-0 bg-linear-to-r from-lime-600 to-lime-800 text-white hover:from-lime-500 hover:to-lime-700"
            >
              {copied ? <FaCheck aria-hidden="true" /> : <FaCopy aria-hidden="true" />} {copied ? 'Copied!' : 'Copy text'}
            </button>
            <button
              type="button"
              onClick={clear}
              disabled={!text}
              className="btn border border-white/15 bg-transparent text-white hover:bg-white/10"
            >
              <FaEraser aria-hidden="true" /> Clear
            </button>
          </div>

          <dl aria-label="Counts" aria-live="polite" className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-3">
            <Stat label="Words" value={n(a.words)} />
            <Stat label="Characters" value={n(a.characters)} />
            <Stat label="No spaces" value={n(a.charactersNoSpaces)} />
            <Stat label="Sentences" value={n(a.sentences)} />
            <Stat label="Paragraphs" value={n(a.paragraphs)} />
            <Stat label="Reading time" value={formatDuration(a.readingSeconds)} />
            <Stat label="Speaking time" value={formatDuration(a.speakingSeconds)} />
          </dl>

          <div className="mt-8 border-t border-white/10 pt-6">
            <h2 className={`mb-3 text-xs font-bold uppercase tracking-wider ${theme.accent}`}>Top keywords</h2>
            {a.keywords.length === 0 ? (
              <p className="text-sm text-slate-300">Keywords appear here as you type. Common words like “the” are skipped.</p>
            ) : (
              <ol aria-label="Top keywords" className="space-y-2">
                {a.keywords.map((k) => (
                  <li key={k.word} className="flex items-center gap-3 text-sm">
                    <span className="w-32 truncate font-semibold text-white sm:w-48">{k.word}</span>
                    <span className="h-1.5 flex-1 overflow-hidden rounded-full bg-white/10" aria-hidden="true">
                      <span className="block h-full rounded-full bg-lime-400" style={{ width: `${Math.min(100, k.percent)}%` }} />
                    </span>
                    <span className="w-8 text-right tabular-nums text-white">{k.count}</span>
                    <span className="w-14 text-right tabular-nums text-slate-300">{k.percent}%</span>
                  </li>
                ))}
              </ol>
            )}
          </div>

          <p className="mt-6 flex items-center justify-center gap-2 text-xs font-medium text-slate-300">
            <FaLock className="text-lime-400" aria-hidden="true" /> Counted on your device — never sent or stored
          </p>
        </section>

        <FeatureGrid
          accent={theme.accent}
          items={[
            { icon: FaBolt, label: 'Instant', desc: 'Counts as you type' },
            { icon: FaUserSecret, label: 'Private', desc: 'Never leaves your device' },
            { icon: FaCopy, label: 'Unlimited', desc: 'Free, no sign-up required' },
          ]}
        />
      </div>

      <Faq
        accent={theme.accent}
        items={[
          {
            q: 'Is my text sent anywhere?',
            a: 'No. Everything is counted in your browser. Your text is not uploaded, saved or shared, and it is gone when you close or reload the page.',
          },
          {
            q: 'How is the reading time worked out?',
            a: `Reading time assumes ${READING_WPM} words a minute, the average for adults reading silently. Speaking time assumes ${SPEAKING_WPM} words a minute, a normal pace for a speech or a voice-over.`,
          },
          {
            q: 'How are words and sentences counted?',
            a: 'Words are runs of letters or numbers, so “don’t” and “3.14” count once and dashes or emoji on their own do not count. Sentences end with a full stop, question mark or exclamation mark. Chinese and Japanese text is counted too, even without spaces.',
          },
          {
            q: 'What are top keywords?',
            a: 'The 10 words you use most, with how many times and what share of your text they make up. Short words (under 3 letters) and common English words like “the” and “and” are left out.',
          },
        ]}
      />
    </ToolPage>
  )
}
