import { createFileRoute, Link } from '@tanstack/react-router'
import { AsYouType, getExampleNumber, parsePhoneNumberFromString, type CountryCode } from 'libphonenumber-js'
import mobileExamples from 'libphonenumber-js/mobile/examples'
import { useEffect, useMemo, useRef, useState } from 'react'
import { FaBolt, FaGlobe, FaHistory, FaLock, FaQrcode, FaTimes } from 'react-icons/fa'
import { CountryPicker } from '@/components/text-anyone/CountryPicker'
import { messengerById } from '@/components/text-anyone/messengers'
import { PlatformPicker } from '@/components/text-anyone/PlatformPicker'
import { Faq, FeatureGrid, FieldLabel } from '@/components/tool/sections'
import { ToolPage } from '@/components/tool/ToolPage'
import { countryFromLocale, isSupportedCountry } from '@jgb/core/countries'
import { countryFlag } from '@jgb/core/geo-format'
import { readLocal, writeLocal } from '@/lib/local-store'
import { buildMessengerUrls, SUPPORTS_MESSAGE, type MessengerId } from '@jgb/core/messenger-links'
import { normalizePhoneInput } from '@jgb/core/phone-input'
import { clearRecent, forgetNumber, loadRecent, rememberNumber, type RecentNumber } from '@/lib/recent-numbers'
import { track } from '@/lib/track'
import { toolSeo } from '@/site'
import { toolById } from '@/tools'

export const Route = createFileRoute('/text')({
  head: ({ match }) => toolSeo('text', match.context.i18n.locale),
  component: TextPage,
})

/** Last-used country and platform, remembered on this device. */
type Prefs = { country?: CountryCode; platform?: MessengerId }
const PREFS_KEY = 'textAnyone.prefs'
const savePrefs = (prefs: Prefs) => writeLocal(PREFS_KEY, { ...readLocal<Prefs>(PREFS_KEY, {}), ...prefs })

const inputClass =
  'w-full rounded-2xl border-white/10 bg-black/60 text-white placeholder:text-slate-400 transition-all focus:border-purple-500 focus:outline-none focus:ring-2 focus:ring-purple-500/20'

function TextPage() {
  const theme = toolById('text').theme
  const [country, setCountry] = useState<CountryCode>('US')
  const [platform, setPlatform] = useState<MessengerId>('whatsapp')
  const [phoneNumber, setPhoneNumber] = useState('')
  const [phoneTouched, setPhoneTouched] = useState(false)
  const [message, setMessage] = useState('')
  const [copied, setCopied] = useState(false)
  const [recent, setRecent] = useState<RecentNumber[]>([])
  const phoneRef = useRef<HTMLInputElement | null>(null)

  // Restore saved choices, or guess the country from the browser locale. Runs after mount
  // because neither localStorage nor navigator exist during SSR.
  useEffect(() => {
    const prefs = readLocal<Prefs>(PREFS_KEY, {})
    const initial = isSupportedCountry(prefs.country) ? prefs.country : countryFromLocale(navigator.languages ?? [navigator.language])
    /* eslint-disable react-hooks/set-state-in-effect */
    if (initial) setCountry(initial)
    if (prefs.platform) setPlatform(messengerById(prefs.platform).id)
    setRecent(loadRecent())
    /* eslint-enable react-hooks/set-state-in-effect */
  }, [])

  const parsed = useMemo(
    () => (phoneNumber.trim() ? (parsePhoneNumberFromString(phoneNumber.trim(), country) ?? null) : null),
    [country, phoneNumber],
  )
  const isValid = Boolean(parsed?.isValid())
  const validationMessage = phoneTouched && phoneNumber.trim() && !isValid ? 'Enter a valid number for the selected country.' : undefined
  const chatUrl = useMemo(
    () => (parsed?.isValid() ? buildMessengerUrls(parsed.number, message)[platform] : undefined),
    [parsed, message, platform],
  )
  const phonePlaceholder = useMemo(() => getExampleNumber(country, mobileExamples)?.formatNational() ?? 'Phone number', [country])
  const messenger = messengerById(platform)

  const selectCountry = (next: CountryCode) => {
    setCountry(next)
    savePrefs({ country: next })
    // Reformat the digits already typed for the new country, then go back to the phone field.
    setPhoneNumber(new AsYouType(next).input(phoneNumber.replace(/\D/g, '')))
    requestAnimationFrame(() => phoneRef.current?.focus())
  }

  const selectPlatform = (next: MessengerId) => {
    setPlatform(next)
    savePrefs({ platform: next })
  }

  const onPhoneChange = (raw: string) => {
    if (!phoneTouched) setPhoneTouched(true)
    const value = normalizePhoneInput(raw)
    // A pasted/typed international number ("+509 3456 7890") picks its own country.
    if (value.trim().startsWith('+')) {
      const intl = parsePhoneNumberFromString(value)
      if (isSupportedCountry(intl?.country) && intl.country !== country) {
        setCountry(intl.country)
        savePrefs({ country: intl.country })
        setPhoneNumber(intl.formatNational())
        return
      }
    }
    setPhoneNumber(new AsYouType(country).input(value))
  }

  /** Remember the number on this device and count the (anonymous) usage event. */
  const onChatStarted = (event: 'open_chat' | 'copy_link') => {
    if (!parsed?.isValid()) return
    track('text', event, platform)
    setRecent(rememberNumber({ e164: parsed.number, country: parsed.country ?? country, platform }))
  }

  const fillFromRecent = (r: RecentNumber) => {
    setCountry(r.country)
    setPlatform(r.platform)
    setPhoneTouched(true)
    setPhoneNumber(parsePhoneNumberFromString(r.e164)?.formatNational() ?? r.e164)
  }

  const copyLink = async () => {
    if (!chatUrl) return
    try {
      await navigator.clipboard.writeText(chatUrl)
      onChatStarted('copy_link')
      setCopied(true)
      setTimeout(() => setCopied(false), 1500)
    } catch {
      // Clipboard blocked; the chat button still works.
    }
  }

  return (
    <ToolPage tool="text">
      <div className="mx-auto w-full max-w-2xl">
        <div className="relative">
          <div className="pointer-events-none absolute inset-0 overflow-hidden rounded-3xl border border-white/15 bg-slate-900/90 shadow-[0_0_60px_rgba(168,85,247,0.1)] backdrop-blur-2xl">
            <div className="absolute right-0 top-0 -mr-16 -mt-16 h-64 w-64 rounded-full bg-purple-500/10 blur-[80px]" />
            <div className="absolute bottom-0 left-0 -mb-16 -ml-16 h-64 w-64 rounded-full bg-blue-500/10 blur-[80px]" />
          </div>

          <div className="relative z-10 p-6 md:p-6">
            <form onSubmit={(e) => e.preventDefault()} className="space-y-6">
              <div className="grid grid-cols-2 gap-4">
                <PlatformPicker value={platform} onChange={selectPlatform} accent={theme.accent} />
                <CountryPicker value={country} onSelect={selectCountry} accent={theme.accent} />

                <div className="relative z-10 col-span-2">
                  <FieldLabel htmlFor="phone" accent={theme.accent}>
                    Phone Number
                  </FieldLabel>
                  <input
                    id="phone"
                    ref={phoneRef}
                    type="tel"
                    value={phoneNumber}
                    onChange={(e) => onPhoneChange(e.target.value)}
                    onBlur={() => setPhoneTouched(true)}
                    placeholder={phonePlaceholder}
                    inputMode="tel"
                    autoComplete="tel"
                    aria-invalid={Boolean(validationMessage)}
                    className={`input h-14 px-5 font-mono text-lg tracking-wide ${inputClass} ${validationMessage ? 'border-red-500/40 focus:border-red-500 focus:ring-red-500/20' : ''}`}
                  />
                  {validationMessage ? (
                    <p className="mt-2 pl-1 text-xs font-semibold text-red-400">{validationMessage}</p>
                  ) : parsed?.number ? (
                    <p className="mt-2 pl-1 text-[10px] font-bold uppercase tracking-widest text-slate-400">E.164: {parsed.number}</p>
                  ) : null}
                </div>
              </div>

              <div>
                <FieldLabel htmlFor="message" accent={theme.accent}>
                  Message <span className="font-medium normal-case tracking-normal text-slate-400">(optional)</span>
                </FieldLabel>
                <textarea
                  id="message"
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  rows={2}
                  maxLength={1000}
                  placeholder="Hi! Got your number from…"
                  className={`textarea resize-none px-5 py-3 text-base ${inputClass}`}
                />
                {message.trim() && !SUPPORTS_MESSAGE.has(platform) && (
                  <p className="mt-2 pl-1 text-xs font-medium text-slate-300">
                    {messenger.name} links can't pre-fill a message. Copy it before opening the chat.
                  </p>
                )}
              </div>

              {platform === 'telegram' && (
                <p className="rounded-xl border border-amber-500/20 bg-amber-500/10 px-4 py-3 text-xs font-medium text-amber-300/80">
                  Telegram only opens the chat if the recipient allows people to find them by phone number.
                </p>
              )}

              <div className="space-y-3 pt-2">
                <a
                  href={chatUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-disabled={!isValid}
                  onClick={(e) => (isValid ? onChatStarted('open_chat') : e.preventDefault())}
                  className={`group relative block w-full overflow-hidden rounded-2xl border p-4 transition-all duration-300 ${
                    isValid
                      ? `bg-linear-to-r ${messenger.gradient} border-white/20 shadow-lg hover:scale-[1.02] ${messenger.shadow}`
                      : 'cursor-not-allowed border-white/10 bg-slate-800'
                  }`}
                >
                  <span className="relative flex items-center justify-center gap-3">
                    <messenger.icon
                      className={`text-2xl transition-transform duration-300 ${isValid ? 'text-white group-hover:scale-110' : 'text-slate-400'}`}
                      aria-hidden="true"
                    />
                    <span className={`text-lg font-bold tracking-wide ${isValid ? 'text-white' : 'text-slate-300'}`}>
                      {isValid ? `Chat on ${messenger.name}` : 'Enter a valid number'}
                    </span>
                  </span>
                </a>
                {isValid && (
                  <div className="flex items-center justify-center gap-6 py-1 text-sm font-semibold">
                    <button type="button" onClick={copyLink} className="text-slate-300 transition-colors hover:text-white">
                      {copied ? 'Link copied!' : 'Copy link'}
                    </button>
                    {platform === 'whatsapp' && parsed && (
                      <Link
                        to="/qr"
                        reloadDocument
                        search={{ type: 'whatsapp', phone: parsed.number, msg: message.trim() || undefined }}
                        className="inline-flex items-center gap-1.5 text-slate-300 transition-colors hover:text-white"
                      >
                        <FaQrcode aria-hidden="true" /> QR code for this chat
                      </Link>
                    )}
                  </div>
                )}
              </div>
            </form>

            <p className="mt-6 flex items-center justify-center gap-2 py-2 text-xs font-medium text-slate-300">
              <FaLock className="text-purple-500" aria-hidden="true" />
              Recent numbers are saved only on this device
            </p>
          </div>
        </div>

        {recent.length > 0 && (
          <section aria-label="Recent numbers" className="mt-8">
            <div className="mb-3 flex items-center justify-between px-1">
              <h2 className="flex items-center gap-2 text-xs font-bold uppercase tracking-[0.2em] text-slate-300">
                <FaHistory className={theme.accent} aria-hidden="true" /> Recent
              </h2>
              <button
                type="button"
                onClick={() => setRecent(clearRecent())}
                className="text-xs text-slate-300 transition-colors hover:text-white"
              >
                Clear
              </button>
            </div>
            <ul className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              {recent.map((r) => {
                const m = messengerById(r.platform)
                const pretty = parsePhoneNumberFromString(r.e164)?.formatInternational() ?? r.e164
                return (
                  <li
                    key={r.e164}
                    className="flex items-center rounded-2xl border border-white/10 bg-white/8 transition-colors hover:bg-white/12"
                  >
                    <button
                      type="button"
                      onClick={() => fillFromRecent(r)}
                      className="flex min-w-0 flex-1 items-center gap-3 px-4 py-3 text-left"
                    >
                      <span className="text-lg">{countryFlag(r.country)}</span>
                      <span className="flex-1 truncate font-mono text-sm text-slate-100">{pretty}</span>
                      <m.icon className={`shrink-0 ${m.text}`} aria-label={m.name} />
                    </button>
                    <button
                      type="button"
                      onClick={() => setRecent(forgetNumber(r.e164))}
                      aria-label={`Remove ${pretty}`}
                      className="px-3 py-3 text-slate-400 transition-colors hover:text-white"
                    >
                      <FaTimes className="text-xs" aria-hidden="true" />
                    </button>
                  </li>
                )
              })}
            </ul>
          </section>
        )}

        <FeatureGrid
          accent={theme.accent}
          items={[
            { icon: FaLock, label: 'Private', desc: 'Stays on your device' },
            { icon: FaBolt, label: 'Instant', desc: 'No sign-up required' },
            { icon: FaGlobe, label: 'Global', desc: 'Any country' },
          ]}
        />
      </div>

      <Faq
        accent={theme.accent}
        items={[
          {
            q: 'Do I need to save the number first?',
            a: 'No. Enter the number, pick the app, and the chat opens directly — nothing is added to your contacts.',
          },
          {
            q: 'Which apps work?',
            a: 'WhatsApp, Telegram, Signal, SMS and Viber. WhatsApp and SMS can also pre-fill your message. Telegram only works if the person allows being found by phone number.',
          },
          {
            q: 'Do you see the numbers I enter?',
            a: 'No. Links are built on your device, and recent numbers are stored only in your browser. We just count, anonymously, that a chat was opened.',
          },
          {
            q: 'Can I make a QR code for my number?',
            a: 'Yes — pick WhatsApp, enter the number and choose “QR code for this chat” for a scannable code you can print or share.',
          },
        ]}
      />
    </ToolPage>
  )
}
