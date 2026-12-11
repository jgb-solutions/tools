import { createFileRoute } from '@tanstack/react-router'
import { useEffect, useState } from 'react'
import { FaCheck, FaCopy, FaLock, FaRedo, FaShieldAlt, FaUserSecret } from 'react-icons/fa'
import { Faq, FeatureGrid, FieldLabel } from '@/components/tool/sections'
import { ToolPage } from '@/components/tool/ToolPage'
import {
  crackTime,
  generatePassphrase,
  generatePassword,
  PASSPHRASE_WORDS,
  passphraseEntropy,
  PASSWORD_LENGTH,
  passwordEntropy,
  strengthOf,
  type PassphraseOptions,
  type PasswordOptions,
} from '@jgb/core/password'
import { track } from '@/lib/track'
import { toolSeo } from '@/site'
import { toolById } from '@/tools'

export const Route = createFileRoute('/password-generator')({
  head: ({ match }) => toolSeo('password', match.context.i18n.locale),
  component: PasswordPage,
})

type Mode = 'password' | 'passphrase'

const STRENGTH_STYLES = {
  1: { bar: 'bg-rose-500', text: 'text-rose-300' },
  2: { bar: 'bg-amber-400', text: 'text-amber-300' },
  3: { bar: 'bg-emerald-500', text: 'text-emerald-300' },
  4: { bar: 'bg-emerald-400', text: 'text-emerald-200' },
} as const

const CHAR_TYPES = [
  { key: 'upper', label: 'Uppercase (A–Z)' },
  { key: 'lower', label: 'Lowercase (a–z)' },
  { key: 'digits', label: 'Numbers (0–9)' },
  { key: 'symbols', label: 'Symbols (!@#…)' },
] as const

const SEPARATORS = [
  { value: '-', label: 'Hyphen  (word-word)' },
  { value: ' ', label: 'Space  (word word)' },
  { value: '.', label: 'Dot  (word.word)' },
  { value: '_', label: 'Underscore  (word_word)' },
  { value: '', label: 'None  (wordword)' },
]

function Toggle({
  label,
  checked,
  onChange,
  disabled = false,
}: {
  label: string
  checked: boolean
  onChange: (v: boolean) => void
  disabled?: boolean
}) {
  return (
    <label
      className={`flex items-center justify-between gap-3 rounded-xl border border-white/10 bg-white/5 px-4 py-3 text-sm font-medium text-slate-200 ${disabled ? 'cursor-not-allowed' : 'cursor-pointer hover:bg-white/8'}`}
    >
      {label}
      <input
        type="checkbox"
        className="toggle toggle-success toggle-sm"
        checked={checked}
        disabled={disabled}
        onChange={(e) => onChange(e.target.checked)}
      />
    </label>
  )
}

function PasswordPage() {
  const theme = toolById('password').theme
  const [mode, setMode] = useState<Mode>('password')
  const [pw, setPw] = useState<PasswordOptions>({
    length: PASSWORD_LENGTH.default,
    lower: true,
    upper: true,
    digits: true,
    symbols: true,
    avoidAmbiguous: false,
  })
  const [pp, setPp] = useState<PassphraseOptions>({
    words: PASSPHRASE_WORDS.default,
    separator: '-',
    capitalize: true,
    includeNumber: true,
  })
  const [value, setValue] = useState<string | null>(null)
  const [copied, setCopied] = useState(false)

  const make = (m: Mode, p: PasswordOptions, f: PassphraseOptions) => (m === 'password' ? generatePassword(p) : generatePassphrase(f))
  const regenerate = (m = mode, p = pw, f = pp) => {
    setValue(make(m, p, f))
    setCopied(false)
  }

  // Generate in the browser after mount: a server-rendered random value would never match the client's.
  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => setValue(make('password', pw, pp)), []) // eslint-disable-line react-hooks/exhaustive-deps

  const setPasswordOption = <K extends keyof PasswordOptions>(key: K, v: PasswordOptions[K]) => {
    const next = { ...pw, [key]: v }
    setPw(next)
    regenerate('password', next, pp)
  }
  const setPassphraseOption = <K extends keyof PassphraseOptions>(key: K, v: PassphraseOptions[K]) => {
    const next = { ...pp, [key]: v }
    setPp(next)
    regenerate('passphrase', pw, next)
  }
  const switchMode = (m: Mode) => {
    setMode(m)
    regenerate(m)
  }

  const onCount = CHAR_TYPES.filter((t) => pw[t.key]).length
  const bits = mode === 'password' ? passwordEntropy(pw) : passphraseEntropy(pp)
  const strength = strengthOf(bits)
  const style = STRENGTH_STYLES[strength.level]

  const copy = async () => {
    if (!value) return
    try {
      await navigator.clipboard.writeText(value)
      setCopied(true)
      setTimeout(() => setCopied(false), 1500)
      track('password', 'copy', mode)
    } catch {
      // Clipboard blocked: the value is still selectable.
    }
  }

  return (
    <ToolPage tool="password">
      <div className="mx-auto max-w-2xl">
        <section
          aria-label="Generator"
          className="rounded-3xl border border-white/15 bg-slate-900/90 p-6 shadow-[0_0_60px_rgba(16,185,129,0.08)] md:p-6"
        >
          <div role="tablist" aria-label="Type" className="mb-6 grid grid-cols-2 gap-2 rounded-2xl bg-black/40 p-1">
            {(['password', 'passphrase'] as const).map((m) => (
              <button
                key={m}
                type="button"
                role="tab"
                aria-selected={mode === m}
                onClick={() => switchMode(m)}
                className={`rounded-xl px-4 py-2.5 text-sm font-bold capitalize transition-colors ${mode === m ? 'bg-white text-slate-950' : 'text-slate-200 hover:bg-white/10'}`}
              >
                {m}
              </button>
            ))}
          </div>

          {/* Output */}
          <div className="rounded-2xl border border-white/10 bg-black/60 p-4">
            <output
              aria-label={mode === 'password' ? 'Generated password' : 'Generated passphrase'}
              aria-live="polite"
              className="block min-h-[3.5rem] break-all font-mono text-xl leading-relaxed text-white select-all md:text-2xl"
            >
              {value ?? ' '}
            </output>
            <div className="mt-4 flex gap-2">
              <button
                type="button"
                onClick={copy}
                disabled={!value}
                className="btn flex-1 border-0 bg-linear-to-r from-emerald-600 to-green-700 text-white hover:from-emerald-500 hover:to-green-600"
              >
                {copied ? <FaCheck aria-hidden="true" /> : <FaCopy aria-hidden="true" />} {copied ? 'Copied!' : 'Copy'}
              </button>
              <button
                type="button"
                onClick={() => regenerate()}
                aria-label="Generate a new one"
                className="btn border border-white/15 bg-transparent text-white hover:bg-white/10"
              >
                <FaRedo aria-hidden="true" /> New
              </button>
            </div>
          </div>

          {/* Strength */}
          <div className="mt-5" aria-live="polite">
            <div className="flex items-center justify-between text-sm">
              <span className={`font-bold ${style.text}`}>{strength.label}</span>
              <span className="tabular-nums text-slate-400">{Math.round(bits)} bits</span>
            </div>
            <div className="mt-2 grid grid-cols-4 gap-1.5" aria-hidden="true">
              {[1, 2, 3, 4].map((n) => (
                <span key={n} className={`h-1.5 rounded-full ${n <= strength.level ? style.bar : 'bg-white/10'}`} />
              ))}
            </div>
            <p className="mt-2 text-xs text-slate-300">
              Would take {crackTime(bits)} to crack with a fast offline attack (10 billion guesses a second).
            </p>
          </div>

          {/* Options */}
          <div className="mt-8 space-y-5 border-t border-white/10 pt-6">
            {mode === 'password' ? (
              <>
                <div>
                  <FieldLabel htmlFor="pw-length" accent={theme.accent}>
                    Length: {pw.length} characters
                  </FieldLabel>
                  <input
                    id="pw-length"
                    type="range"
                    min={PASSWORD_LENGTH.min}
                    max={PASSWORD_LENGTH.max}
                    value={pw.length}
                    onChange={(e) => setPasswordOption('length', Number(e.target.value))}
                    className="range range-success range-sm w-full"
                  />
                </div>
                <div className="grid gap-2 sm:grid-cols-2">
                  {CHAR_TYPES.map(({ key, label }) => (
                    <Toggle
                      key={key}
                      label={label}
                      checked={pw[key]}
                      // Keep at least one character type on.
                      disabled={pw[key] && onCount === 1}
                      onChange={(v) => setPasswordOption(key, v)}
                    />
                  ))}
                </div>
                <Toggle
                  label="Avoid look-alikes (I, l, 1, O, 0)"
                  checked={pw.avoidAmbiguous}
                  onChange={(v) => setPasswordOption('avoidAmbiguous', v)}
                />
              </>
            ) : (
              <>
                <div>
                  <FieldLabel htmlFor="pp-words" accent={theme.accent}>
                    Words: {pp.words}
                  </FieldLabel>
                  <input
                    id="pp-words"
                    type="range"
                    min={PASSPHRASE_WORDS.min}
                    max={PASSPHRASE_WORDS.max}
                    value={pp.words}
                    onChange={(e) => setPassphraseOption('words', Number(e.target.value))}
                    className="range range-success range-sm w-full"
                  />
                </div>
                <div>
                  <FieldLabel htmlFor="pp-sep" accent={theme.accent}>
                    Separator
                  </FieldLabel>
                  <select
                    id="pp-sep"
                    value={pp.separator}
                    onChange={(e) => setPassphraseOption('separator', e.target.value)}
                    className="select w-full border-white/10 bg-black/60 text-white"
                  >
                    {SEPARATORS.map((s) => (
                      <option key={s.label} value={s.value}>
                        {s.label}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="grid gap-2 sm:grid-cols-2">
                  <Toggle label="Capitalize words" checked={pp.capitalize} onChange={(v) => setPassphraseOption('capitalize', v)} />
                  <Toggle label="Add a number" checked={pp.includeNumber} onChange={(v) => setPassphraseOption('includeNumber', v)} />
                </div>
              </>
            )}
          </div>

          <p className="mt-6 flex items-center justify-center gap-2 text-xs font-medium text-slate-300">
            <FaLock className="text-emerald-400" aria-hidden="true" /> Generated on your device — never sent or stored
          </p>
        </section>

        <FeatureGrid
          accent={theme.accent}
          items={[
            { icon: FaShieldAlt, label: 'Secure', desc: 'Cryptographic randomness' },
            { icon: FaUserSecret, label: 'Private', desc: 'Never leaves your device' },
            { icon: FaRedo, label: 'Unlimited', desc: 'Free, no sign-up required' },
          ]}
        />
      </div>

      <Faq
        accent={theme.accent}
        items={[
          {
            q: 'Are these passwords safe to use?',
            a: 'Yes. They are created in your browser with its cryptographic random number generator (the same one used for encryption keys) and are never sent to our server or saved.',
          },
          {
            q: 'Password or passphrase?',
            a: 'Passwords are compact and great for password managers. Passphrases ("Ocean-Fever-Magic-Lunar42") are easier to remember and type — use one for things you type often, like your computer login or password manager.',
          },
          {
            q: 'How long should it be?',
            a: 'Aim for “Strong” or better: at least 16 random characters, or 5 or more words. Use a different password for every site and keep them in a password manager.',
          },
          {
            q: 'Where do the passphrase words come from?',
            a: 'A public list of 2,048 common, easy-to-spell English words (the BIP-39 list). Every word is picked at random, so a 5-word passphrase has about 2048⁵ possibilities.',
          },
        ]}
      />
    </ToolPage>
  )
}
