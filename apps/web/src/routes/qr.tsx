import { createFileRoute } from '@tanstack/react-router'
import QRCode from 'qrcode'
import { useEffect, useMemo, useState } from 'react'
import type { IconType } from 'react-icons'
import {
  FaAddressCard,
  FaCamera,
  FaCheck,
  FaCopy,
  FaDownload,
  FaEnvelope,
  FaExclamationTriangle,
  FaFont,
  FaImage,
  FaLink,
  FaLock,
  FaPhone,
  FaPlus,
  FaQrcode,
  FaTimes,
  FaWhatsapp,
  FaWifi,
} from 'react-icons/fa'
import { QrScan, SCAN_CAMERA_HASH } from '@/components/qr/QrScan'
import { Faq, FieldLabel } from '@/components/tool/sections'
import { ToolPage } from '@/components/tool/ToolPage'
import { buildQrPayload, QR_PHONE_TYPES, type PhoneParser, type QrFields, type QrPayload } from '@jgb/core/qr-payloads'
import { QR_TYPES, type QrType } from '@jgb/core/qr-types'
import { addQrLogo, qrColorWarning } from '@jgb/core/qr-style'
import { track } from '@/lib/track'
import { toolSeo } from '@/site'
import { toolById } from '@/tools'

type Search = { type?: QrType; url?: string; text?: string; phone?: string; msg?: string }

/** For content types that never read a phone number (see QR_PHONE_TYPES). */
const noPhone: PhoneParser = () => null

export const Route = createFileRoute('/qr')({
  head: ({ match }) => toolSeo('qr', match.context.i18n.locale),
  // Pre-fill from links, e.g. Text Anyone's "QR code for this chat": /qr?type=whatsapp&phone=…&msg=…
  validateSearch: (s: Record<string, unknown>): Search => {
    const str = (v: unknown) => (typeof v === 'string' && v.length <= 2000 ? v : undefined)
    const type = QR_TYPES.includes(s.type as QrType) ? (s.type as QrType) : undefined
    return { type, url: str(s.url), text: str(s.text), phone: str(s.phone), msg: str(s.msg) }
  },
  component: QrPage,
})

const TYPES: { id: QrType; label: string; icon: IconType }[] = [
  { id: 'url', label: 'Link', icon: FaLink },
  { id: 'text', label: 'Text', icon: FaFont },
  { id: 'wifi', label: 'Wi-Fi', icon: FaWifi },
  { id: 'whatsapp', label: 'WhatsApp', icon: FaWhatsapp },
  { id: 'email', label: 'Email', icon: FaEnvelope },
  { id: 'phone', label: 'Phone', icon: FaPhone },
  { id: 'contact', label: 'Contact', icon: FaAddressCard },
]

const SIZES = [256, 512, 1024] as const
const LEVELS = [
  { id: 'L', label: 'Low', hint: 'Smallest code' },
  { id: 'M', label: 'Medium', hint: 'Good default' },
  { id: 'Q', label: 'High', hint: 'Survives smudges' },
  { id: 'H', label: 'Max', hint: 'For printing / logos' },
] as const

/** A picked logo as a small PNG data URL (at most 256 px; also drops the file's metadata). Never uploaded. */
async function readLogo(file: File): Promise<string> {
  const bitmap = await createImageBitmap(file)
  const scale = Math.min(1, 256 / Math.max(bitmap.width, bitmap.height))
  const canvas = Object.assign(document.createElement('canvas'), {
    width: Math.round(bitmap.width * scale),
    height: Math.round(bitmap.height * scale),
  })
  canvas.getContext('2d')?.drawImage(bitmap, 0, 0, canvas.width, canvas.height)
  bitmap.close()
  return canvas.toDataURL('image/png')
}

/** Draws an SVG (logo included) onto a canvas and returns it as a PNG. */
async function svgToPng(svg: string, size: number): Promise<Blob> {
  const img = new Image()
  img.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`
  await img.decode()
  const canvas = Object.assign(document.createElement('canvas'), { width: size, height: size })
  canvas.getContext('2d')?.drawImage(img, 0, 0, size, size)
  return new Promise((resolve, reject) => canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('PNG failed'))), 'image/png'))
}

const inputClass =
  'input w-full h-12 bg-black/60 border-white/10 text-white placeholder:text-slate-400 focus:border-violet-400 focus:ring-2 focus:ring-violet-500/20 focus:outline-none rounded-xl'
const ACCENT = toolById('qr').theme.accent

function Field({ id, label, children, hint }: { id: string; label: string; children: React.ReactNode; hint?: string }) {
  return (
    <div>
      <FieldLabel htmlFor={id} accent={ACCENT}>
        {label}
      </FieldLabel>
      {children}
      {hint && <p className="mt-1.5 pl-1 text-xs text-slate-400">{hint}</p>}
    </div>
  )
}

function QrPage() {
  const theme = toolById('qr').theme
  const search = Route.useSearch()
  const [type, setType] = useState<QrType>(search.type ?? 'url')
  const [fields, setFields] = useState<QrFields>({
    url: search.url ?? '',
    text: search.text ?? '',
    phone: search.phone ?? '',
    message: search.msg ?? '',
    security: 'WPA',
  })
  const [fg, setFg] = useState('#0f172a')
  const [bg, setBg] = useState('#ffffff')
  const [size, setSize] = useState<(typeof SIZES)[number]>(512)
  const [level, setLevel] = useState<(typeof LEVELS)[number]['id']>('M')
  const [svg, setSvg] = useState<string | null>(null)
  const [copied, setCopied] = useState(false)
  const [copyError, setCopyError] = useState<string | null>(null)
  const [showPassword, setShowPassword] = useState(false)
  const [logo, setLogo] = useState<string | null>(null)
  const [logoError, setLogoError] = useState<string | null>(null)
  // Create or Scan. Scan opens from /qr#scan, and starts the camera from /qr#scan-camera (the page
  // reloads itself there before using the camera; see QrScan). Read after hydration, as the page is
  // prerendered.
  const [mode, setMode] = useState<'create' | 'scan'>('create')
  const [autoStartCamera, setAutoStartCamera] = useState(false)
  useEffect(() => {
    if (!location.hash.startsWith('#scan')) return
    // eslint-disable-next-line react-hooks/set-state-in-effect -- reads the address once after hydration
    setMode('scan')
    setAutoStartCamera(location.hash === SCAN_CAMERA_HASH)
  }, [])
  const switchMode = (next: 'create' | 'scan') => {
    setMode(next)
    setAutoStartCamera(false)
    history.replaceState(history.state, '', next === 'scan' ? '#scan' : location.pathname + location.search)
  }

  const set = (key: keyof QrFields) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    const value = e.target.type === 'checkbox' ? (e.target as HTMLInputElement).checked : e.target.value
    setFields((f) => ({ ...f, [key]: value }))
  }

  // The phone-number data (libphonenumber-js) loads only when a WhatsApp, phone or contact code
  // is being made, so the page itself stays light.
  const needsPhone = QR_PHONE_TYPES.has(type)
  const [toE164, setToE164] = useState<PhoneParser | null>(null)
  useEffect(() => {
    if (!needsPhone || toE164) return
    void import('@jgb/core/phone-e164').then((m) => setToE164(() => m.toE164))
  }, [needsPhone, toE164])
  const payload = useMemo<QrPayload>(
    () => (needsPhone && !toE164 ? { ok: false, error: 'Loading…' } : buildQrPayload(type, fields, toE164 ?? noPhone)),
    [type, fields, needsPhone, toE164],
  )
  const colorWarning = qrColorWarning(fg, bg)
  // A logo covers part of the code, so the highest error correction is used with one.
  const effectiveLevel = logo ? 'H' : level
  const options = useMemo(
    () => ({ errorCorrectionLevel: effectiveLevel, margin: 2, color: { dark: fg, light: bg } }),
    [effectiveLevel, fg, bg],
  )
  /** The code as SVG at `width`, with the logo when there is one. */
  const renderSvg = async (value: string, width?: number) => {
    const out = await QRCode.toString(value, { ...options, type: 'svg', ...(width ? { width } : {}) })
    return logo ? addQrLogo(out, logo, bg) : out
  }

  // Render the preview as SVG whenever the content or style changes (all on-device).
  useEffect(() => {
    if (!payload.ok) return
    let cancelled = false
    QRCode.toString(payload.value, { ...options, type: 'svg' })
      .then((out) => !cancelled && setSvg(logo ? addQrLogo(out, logo, bg) : out))
      .catch(() => !cancelled && setSvg(null))
    return () => {
      cancelled = true
    }
  }, [payload, options, logo, bg])

  const preview = payload.ok ? svg : null
  const fileBase = `qr-${type}`

  const download = async (format: 'png' | 'svg') => {
    if (!payload.ok) return
    const out = await renderSvg(payload.value, size)
    const blob = format === 'png' ? await svgToPng(out, size) : new Blob([out], { type: 'image/svg+xml' })
    const href = URL.createObjectURL(blob)
    const a = Object.assign(document.createElement('a'), { href, download: `${fileBase}.${format}` })
    a.click()
    setTimeout(() => URL.revokeObjectURL(href), 1000)
    track('qr', 'download', type)
  }

  const copyImage = async () => {
    if (!payload.ok) return
    setCopyError(null)
    try {
      const blob = await svgToPng(await renderSvg(payload.value, size), size)
      await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })])
      setCopied(true)
      setTimeout(() => setCopied(false), 1500)
      track('qr', 'copy', type)
    } catch {
      setCopyError("Your browser didn't allow copying images. Use Download instead.")
    }
  }

  return (
    <ToolPage tool="qr">
      <div
        role="tablist"
        aria-label="Create or scan"
        className="mx-auto mb-6 grid max-w-sm grid-cols-2 gap-1 rounded-2xl border border-white/10 bg-slate-900/90 p-1"
      >
        {(
          [
            { id: 'create', label: 'Create', icon: FaPlus },
            { id: 'scan', label: 'Scan', icon: FaCamera },
          ] as const
        ).map((m) => (
          <button
            key={m.id}
            type="button"
            role="tab"
            aria-selected={mode === m.id}
            onClick={() => switchMode(m.id)}
            className={`flex items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-bold transition-colors ${
              mode === m.id ? 'bg-violet-500/25 text-white' : 'text-slate-300 hover:bg-white/5 hover:text-white'
            }`}
          >
            <m.icon aria-hidden="true" /> {m.label}
          </button>
        ))}
      </div>

      {mode === 'scan' ? (
        <section
          aria-label="Scan a QR code"
          className="mx-auto max-w-xl rounded-3xl border border-white/15 bg-slate-900/90 p-6 shadow-[0_0_60px_rgba(139,92,246,0.1)]"
        >
          <QrScan autoStartCamera={autoStartCamera} />
        </section>
      ) : (
        <div className="mx-auto grid max-w-5xl gap-6 lg:grid-cols-[1fr_22rem] lg:items-start">
          {/* Form */}
          <section
            aria-label="QR code content"
            className="rounded-3xl border border-white/15 bg-slate-900/90 p-6 md:p-6 shadow-[0_0_60px_rgba(139,92,246,0.1)]"
          >
            <div role="tablist" aria-label="What should the QR code contain?" className="mb-6 grid grid-cols-4 gap-2 sm:grid-cols-7">
              {TYPES.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  role="tab"
                  aria-selected={type === t.id}
                  onClick={() => setType(t.id)}
                  className={`flex flex-col items-center gap-1.5 rounded-xl border px-2 py-3 text-xs font-semibold transition-colors ${
                    type === t.id
                      ? 'border-violet-400/60 bg-violet-500/20 text-white'
                      : 'border-white/10 bg-white/5 text-slate-300 hover:bg-white/10 hover:text-white'
                  }`}
                >
                  <t.icon className="text-lg" aria-hidden="true" />
                  {t.label}
                </button>
              ))}
            </div>

            <div role="tabpanel" className="space-y-5">
              {type === 'url' && (
                <Field id="qr-url" label="Link">
                  <input
                    id="qr-url"
                    className={inputClass}
                    value={fields.url}
                    onChange={set('url')}
                    placeholder="example.com/menu"
                    inputMode="url"
                    autoCapitalize="off"
                    spellCheck={false}
                  />
                </Field>
              )}

              {type === 'text' && (
                <Field id="qr-text" label="Text">
                  <textarea
                    id="qr-text"
                    className={`${inputClass} h-28 py-3 resize-none`}
                    value={fields.text}
                    onChange={set('text')}
                    placeholder="Anything you like…"
                    maxLength={1500}
                  />
                </Field>
              )}

              {type === 'wifi' && (
                <>
                  <Field id="qr-ssid" label="Network name">
                    <input
                      id="qr-ssid"
                      className={inputClass}
                      value={fields.ssid ?? ''}
                      onChange={set('ssid')}
                      placeholder="Cafe Wi-Fi"
                      autoCapitalize="off"
                      spellCheck={false}
                    />
                  </Field>
                  <div className="grid gap-5 sm:grid-cols-2">
                    <Field id="qr-security" label="Security">
                      <select id="qr-security" className={`${inputClass} select`} value={fields.security} onChange={set('security')}>
                        <option value="WPA">WPA / WPA2 / WPA3</option>
                        <option value="WEP">WEP (old)</option>
                        <option value="nopass">No password</option>
                      </select>
                    </Field>
                    {fields.security !== 'nopass' && (
                      <Field id="qr-password" label="Password">
                        <input
                          id="qr-password"
                          className={inputClass}
                          type={showPassword ? 'text' : 'password'}
                          value={fields.password ?? ''}
                          onChange={set('password')}
                          autoComplete="off"
                        />
                      </Field>
                    )}
                  </div>
                  <div className="flex flex-wrap gap-x-6 gap-y-2 pl-1 text-sm text-slate-300">
                    {fields.security !== 'nopass' && (
                      <label className="flex items-center gap-2">
                        <input
                          type="checkbox"
                          className="checkbox checkbox-sm"
                          checked={showPassword}
                          onChange={(e) => setShowPassword(e.target.checked)}
                        />
                        Show password
                      </label>
                    )}
                    <label className="flex items-center gap-2">
                      <input type="checkbox" className="checkbox checkbox-sm" checked={Boolean(fields.hidden)} onChange={set('hidden')} />
                      Hidden network
                    </label>
                  </div>
                </>
              )}

              {(type === 'whatsapp' || type === 'phone') && (
                <Field id="qr-phone" label="Phone number" hint="Include the country code, like +509 3456 7890.">
                  <input
                    id="qr-phone"
                    className={inputClass}
                    type="tel"
                    inputMode="tel"
                    value={fields.phone}
                    onChange={set('phone')}
                    placeholder="+509 3456 7890"
                  />
                </Field>
              )}
              {type === 'whatsapp' && (
                <Field id="qr-message" label="Message (optional)">
                  <textarea
                    id="qr-message"
                    className={`${inputClass} h-24 py-3 resize-none`}
                    value={fields.message}
                    onChange={set('message')}
                    placeholder="Hi! I'd like to order…"
                    maxLength={1000}
                  />
                </Field>
              )}

              {type === 'email' && (
                <>
                  <Field id="qr-email" label="Email address">
                    <input
                      id="qr-email"
                      className={inputClass}
                      type="email"
                      value={fields.email ?? ''}
                      onChange={set('email')}
                      placeholder="hello@example.com"
                    />
                  </Field>
                  <Field id="qr-subject" label="Subject (optional)">
                    <input id="qr-subject" className={inputClass} value={fields.subject ?? ''} onChange={set('subject')} />
                  </Field>
                  <Field id="qr-body" label="Message (optional)">
                    <textarea
                      id="qr-body"
                      className={`${inputClass} h-24 py-3 resize-none`}
                      value={fields.body ?? ''}
                      onChange={set('body')}
                      maxLength={1000}
                    />
                  </Field>
                </>
              )}

              {type === 'contact' && (
                <>
                  <Field id="qr-name" label="Full name">
                    <input
                      id="qr-name"
                      className={inputClass}
                      value={fields.name ?? ''}
                      onChange={set('name')}
                      placeholder="Jean Pierre"
                      autoComplete="name"
                    />
                  </Field>
                  <div className="grid gap-5 sm:grid-cols-2">
                    <Field id="qr-cphone" label="Phone (optional)">
                      <input
                        id="qr-cphone"
                        className={inputClass}
                        type="tel"
                        value={fields.phone}
                        onChange={set('phone')}
                        placeholder="+509 3456 7890"
                      />
                    </Field>
                    <Field id="qr-cemail" label="Email (optional)">
                      <input id="qr-cemail" className={inputClass} type="email" value={fields.email ?? ''} onChange={set('email')} />
                    </Field>
                    <Field id="qr-org" label="Company (optional)">
                      <input id="qr-org" className={inputClass} value={fields.org ?? ''} onChange={set('org')} />
                    </Field>
                    <Field id="qr-website" label="Website (optional)">
                      <input
                        id="qr-website"
                        className={inputClass}
                        value={fields.website ?? ''}
                        onChange={set('website')}
                        inputMode="url"
                      />
                    </Field>
                  </div>
                </>
              )}
            </div>

            {/* Style */}
            <details className="group mt-6 rounded-2xl border border-white/10 bg-white/5">
              <summary className="flex cursor-pointer list-none items-center justify-between px-4 py-3 text-sm font-semibold text-slate-200">
                Colors, size & error correction
                <span className="text-violet-300 transition-transform group-open:rotate-180" aria-hidden="true">
                  ▼
                </span>
              </summary>
              <div className="grid gap-5 border-t border-white/10 p-4 sm:grid-cols-2">
                <div className="flex gap-4">
                  <label className="flex-1 text-sm text-slate-300">
                    <span className="mb-1 block font-medium">Code</span>
                    <input
                      type="color"
                      aria-label="Code color"
                      value={fg}
                      onChange={(e) => setFg(e.target.value)}
                      className="h-10 w-full cursor-pointer rounded-lg border border-white/15 bg-transparent"
                    />
                  </label>
                  <label className="flex-1 text-sm text-slate-300">
                    <span className="mb-1 block font-medium">Background</span>
                    <input
                      type="color"
                      aria-label="Background color"
                      value={bg}
                      onChange={(e) => setBg(e.target.value)}
                      className="h-10 w-full cursor-pointer rounded-lg border border-white/15 bg-transparent"
                    />
                  </label>
                </div>
                <label className="text-sm text-slate-300">
                  <span className="mb-1 block font-medium">Download size</span>
                  <select
                    className="select w-full bg-black/60 border-white/10 text-white"
                    value={size}
                    onChange={(e) => setSize(Number(e.target.value) as (typeof SIZES)[number])}
                  >
                    {SIZES.map((s) => (
                      <option key={s} value={s}>
                        {s} × {s} px
                      </option>
                    ))}
                  </select>
                </label>
                <fieldset className="sm:col-span-2">
                  <legend className="mb-2 text-sm font-medium text-slate-300">
                    Error correction{logo && <span className="font-normal text-slate-400"> · Max is used with a logo</span>}
                  </legend>
                  <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                    {LEVELS.map((l) => (
                      <label
                        key={l.id}
                        className={`rounded-xl border px-3 py-2 text-xs ${logo ? 'cursor-not-allowed opacity-60' : 'cursor-pointer'} ${effectiveLevel === l.id ? 'border-violet-400/60 bg-violet-500/20 text-white' : 'border-white/10 text-slate-300 hover:bg-white/5'}`}
                      >
                        <input
                          type="radio"
                          name="qr-level"
                          value={l.id}
                          checked={effectiveLevel === l.id}
                          disabled={Boolean(logo)}
                          onChange={() => setLevel(l.id)}
                          className="sr-only"
                        />
                        <span className="block font-semibold">{l.label}</span>
                        <span className="text-slate-400">{l.hint}</span>
                      </label>
                    ))}
                  </div>
                </fieldset>
                {colorWarning && (
                  <p
                    role="status"
                    className="flex items-start gap-2 rounded-xl border border-amber-400/30 bg-amber-500/10 p-3 text-xs text-amber-100 sm:col-span-2"
                  >
                    <FaExclamationTriangle className="mt-0.5 shrink-0" aria-hidden="true" />
                    {colorWarning}
                  </p>
                )}
              </div>
            </details>

            {/* Logo */}
            <div className="mt-4 flex flex-wrap items-center gap-3 rounded-2xl border border-white/10 bg-white/5 px-4 py-3">
              {logo ? (
                <img src={logo} alt="Your logo" className="h-10 w-10 rounded-lg bg-white object-contain p-1" />
              ) : (
                <FaImage className="text-xl text-violet-300" aria-hidden="true" />
              )}
              <div className="min-w-0 flex-1">
                <p className="text-sm font-semibold text-slate-200">Logo in the middle</p>
                <p className="text-xs text-slate-400">Optional. Stays on your device; square images look best.</p>
              </div>
              <label className="btn btn-sm cursor-pointer border border-white/15 bg-transparent text-white hover:bg-white/10">
                {logo ? 'Change' : 'Add logo'}
                <input
                  type="file"
                  accept="image/png,image/jpeg,image/webp,image/svg+xml"
                  aria-label="Logo image"
                  className="sr-only"
                  onChange={async (e) => {
                    const file = e.target.files?.[0]
                    e.target.value = ''
                    if (!file) return
                    setLogoError(null)
                    try {
                      setLogo(await readLogo(file))
                    } catch {
                      setLogoError("That image couldn't be read. Try a PNG or JPEG.")
                    }
                  }}
                />
              </label>
              {logo && (
                <button
                  type="button"
                  onClick={() => setLogo(null)}
                  aria-label="Remove logo"
                  className="btn btn-sm border-0 bg-transparent text-slate-300 hover:bg-white/10 hover:text-white"
                >
                  <FaTimes aria-hidden="true" />
                </button>
              )}
              {logoError && (
                <p role="alert" className="w-full text-xs text-rose-300">
                  {logoError}
                </p>
              )}
            </div>
          </section>

          {/* Preview */}
          <section aria-label="Preview and download" className="rounded-3xl border border-white/15 bg-slate-900/90 p-6 lg:sticky lg:top-24">
            <div
              className="mx-auto flex aspect-square w-full max-w-72 items-center justify-center overflow-hidden rounded-2xl border border-white/10"
              style={{ background: preview ? bg : undefined }}
            >
              {preview ? (
                <img src={`data:image/svg+xml;utf8,${encodeURIComponent(preview)}`} alt="QR code preview" className="h-full w-full" />
              ) : (
                <div className="p-6 text-center">
                  <FaQrcode className="mx-auto mb-3 text-5xl text-slate-600" aria-hidden="true" />
                  <p className="text-sm text-slate-400">{payload.ok ? 'Generating…' : payload.error}</p>
                </div>
              )}
            </div>

            <div className="mt-5 grid grid-cols-2 gap-2">
              <button
                type="button"
                disabled={!preview}
                onClick={() => download('png')}
                className="btn border-0 bg-linear-to-r from-violet-600 to-indigo-700 text-white hover:from-violet-500 hover:to-indigo-600"
              >
                <FaDownload aria-hidden="true" /> PNG
              </button>
              <button
                type="button"
                disabled={!preview}
                onClick={() => download('svg')}
                className="btn border border-white/15 bg-transparent text-white hover:bg-white/10"
              >
                <FaDownload aria-hidden="true" /> SVG
              </button>
              <button
                type="button"
                disabled={!preview}
                onClick={copyImage}
                className="btn col-span-2 border border-white/15 bg-transparent text-white hover:bg-white/10"
              >
                {copied ? <FaCheck aria-hidden="true" /> : <FaCopy aria-hidden="true" />} {copied ? 'Copied!' : 'Copy image'}
              </button>
            </div>
            {copyError && (
              <p role="alert" className="mt-3 text-xs text-rose-300">
                {copyError}
              </p>
            )}
            <p className="mt-4 flex items-center justify-center gap-2 text-xs text-slate-400">
              <FaLock className="text-violet-400" aria-hidden="true" /> Made on your device — nothing is uploaded
            </p>
          </section>
        </div>
      )}

      <Faq
        accent={theme.accent}
        items={[
          {
            q: 'Is it really free?',
            a: 'Yes. No sign-up required, no watermark and no expiry — the codes are plain QR codes that work forever, because they contain your content directly.',
          },
          {
            q: 'Where is my data sent?',
            a: 'Nowhere. Codes are made and read on your device, so things like a Wi-Fi password, your camera and your photos never leave it. We only count, anonymously, that a code was downloaded, copied or scanned (and what kind it was, like a link or Wi-Fi), never what it contains.',
          },
          {
            q: 'How do I scan a QR code?',
            a: 'Choose Scan, then Use camera and point it at the code, or Scan an image to read one from a photo or screenshot. You’ll see what the code holds before anything opens: links are shown in full, with a warning when one looks unsafe, and Wi-Fi codes give you the password to copy. The camera and images are read on your device; nothing is uploaded.',
          },
          { q: 'PNG or SVG?', a: 'PNG for sharing and posting. SVG for print (flyers, menus, stickers) — it stays sharp at any size.' },
          {
            q: 'Why won’t my code scan?',
            a: 'Keep a dark code on a light background with strong contrast, leave the white margin around it, and print it at least 2 cm wide. For printed or partly covered codes, choose High or Max error correction.',
          },
        ]}
      />
    </ToolPage>
  )
}
