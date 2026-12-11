import { useEffect, useRef, useState } from 'react'
import { FaCamera, FaCheck, FaCopy, FaExclamationTriangle, FaEye, FaEyeSlash, FaImage, FaLock, FaStop } from 'react-icons/fa'
import { QR_KIND_LABEL, readQr, URL_WARNING_TEXT, type QrContent } from '@jgb/core/qr-read'
import type { QrDetector } from '@/lib/qr-decode'
import { track } from '@/lib/track'

/**
 * The QR tool's Scan tab: read a code with the camera or from an image, then show what it holds as
 * plain text. Nothing opens on its own: a link is shown in full, with warnings, and opens only when
 * the visitor taps it. The decoder loads on first use (src/lib/qr-decode.ts); frames and images stay
 * on the device.
 */

/** The hash that opens Scan and starts the camera after the QR page reloads itself (see `startCamera`). */
export const SCAN_CAMERA_HASH = '#scan-camera'

type CameraState = 'off' | 'starting' | 'on'

const btnPrimary = 'btn border-0 bg-linear-to-r from-violet-600 to-indigo-700 text-white hover:from-violet-500 hover:to-indigo-600'
const btnGhost = 'btn border border-white/15 bg-transparent text-white hover:bg-white/10'

/** Was this document loaded at /qr? The camera is allowed only in a document loaded there. */
function documentLoadedAtQr(): boolean {
  const nav = performance.getEntriesByType('navigation')[0]
  try {
    return nav ? /^\/qr\/?$/.test(new URL(nav.name).pathname) : location.pathname.startsWith('/qr')
  } catch {
    return false
  }
}

function cameraError(e: unknown): string {
  const name = e instanceof DOMException ? e.name : ''
  if (name === 'NotAllowedError' || name === 'SecurityError')
    return 'Camera access is blocked. Allow the camera for this site in your browser’s settings, or scan an image instead.'
  if (name === 'NotFoundError' || name === 'OverconstrainedError') return 'No camera was found. Scan an image instead.'
  if (name === 'NotReadableError') return 'The camera is busy in another app. Close it and try again.'
  return 'The camera couldn’t start. Scan an image instead.'
}

export function QrScan({ autoStartCamera = false }: { autoStartCamera?: boolean }) {
  const [camera, setCamera] = useState<CameraState>('off')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [result, setResult] = useState<{ raw: string; content: QrContent } | null>(null)
  const videoRef = useRef<HTMLVideoElement>(null)
  const streamRef = useRef<MediaStream | null>(null)
  const loopRef = useRef<number | null>(null)

  const stopCamera = () => {
    if (loopRef.current !== null) clearTimeout(loopRef.current)
    loopRef.current = null
    streamRef.current?.getTracks().forEach((t) => t.stop())
    streamRef.current = null
    setCamera('off')
  }
  // Turn the camera off when leaving the tab or the page.
  useEffect(() => stopCamera, [])

  const show = (raw: string) => {
    const content = readQr(raw)
    setResult({ raw, content })
    setError(null)
    track('qr', 'scan', content.kind)
  }

  const loadDetector = async (): Promise<QrDetector> => (await import('@/lib/qr-decode')).getQrDetector()

  const startCamera = async () => {
    setError(null)
    setResult(null)
    // The camera is allowed only on a page loaded at /qr (security-headers.ts). Coming from another
    // page inside the site keeps that page's policy, so reload the QR page first; it starts the
    // camera itself (SCAN_CAMERA_HASH).
    if (!documentLoadedAtQr()) {
      history.replaceState(history.state, '', `/qr${SCAN_CAMERA_HASH}`)
      location.reload()
      return
    }
    if (!navigator.mediaDevices?.getUserMedia) {
      setError('This browser can’t use the camera here. Scan an image instead.')
      return
    }
    setCamera('starting')
    try {
      const [detector, stream] = await Promise.all([
        loadDetector(),
        navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: 'environment' } }, audio: false }),
      ])
      streamRef.current = stream
      const video = videoRef.current
      if (!video) return stream.getTracks().forEach((t) => t.stop())
      video.srcObject = stream
      await video.play()
      setCamera('on')
      // Read a few frames a second: enough to feel instant, light on the battery.
      const tick = async () => {
        if (!streamRef.current) return
        try {
          if (video.readyState >= 2) {
            const [found] = await detector.detect(video)
            if (found?.rawValue) {
              stopCamera()
              show(found.rawValue)
              return
            }
          }
        } catch {
          // A frame that can't be read; try the next one.
        }
        loopRef.current = window.setTimeout(() => void tick(), 200)
      }
      void tick()
    } catch (e) {
      stopCamera()
      setError(e instanceof DOMException ? cameraError(e) : 'The QR reader couldn’t load. Check your connection and try again.')
    }
  }

  // Arrived here from the reload in startCamera: start the camera now.
  useEffect(() => {
    if (!autoStartCamera) return
    history.replaceState(history.state, '', '/qr#scan')
    // eslint-disable-next-line react-hooks/set-state-in-effect -- starts the camera once, after the reload
    void startCamera()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [autoStartCamera])

  const scanFile = async (file: File) => {
    stopCamera()
    setError(null)
    setResult(null)
    setBusy(true)
    try {
      const { decodeImageFile } = await import('@/lib/qr-decode')
      const raw = await decodeImageFile(file)
      if (raw) show(raw)
      else setError('No QR code found in that image. Try a sharper photo, closer to the code.')
    } catch {
      setError('That image couldn’t be read. Try a PNG or JPEG.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="space-y-5">
      {!result && (
        <div
          className={`relative mx-auto aspect-square w-full max-w-md overflow-hidden rounded-2xl border border-white/10 bg-black/60 ${camera === 'off' ? 'hidden' : ''}`}
        >
          {/* muted + playsInline: iPhones only show a live camera inline this way. */}
          <video ref={videoRef} muted playsInline aria-label="Camera view" className="h-full w-full object-cover" />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-[18%] rounded-2xl border-2 border-violet-300/80 shadow-[0_0_0_999px_rgba(2,6,23,0.45)]"
          />
          <p role="status" className="absolute inset-x-0 bottom-3 text-center text-sm font-semibold text-white drop-shadow">
            {camera === 'starting' ? 'Starting the camera…' : 'Point the camera at a QR code'}
          </p>
        </div>
      )}

      {!result && camera === 'off' && (
        <div className="rounded-2xl border border-dashed border-white/15 bg-white/5 px-6 py-10 text-center">
          <FaCamera className="mx-auto mb-3 text-4xl text-violet-300" aria-hidden="true" />
          <p className="font-semibold text-white">Scan a QR code with your camera or from an image</p>
          <p className="mt-1 text-sm text-slate-400">You’ll see what it contains before anything opens.</p>
        </div>
      )}

      <div className="grid gap-2 sm:grid-cols-2">
        {camera === 'off' ? (
          <button type="button" onClick={() => void startCamera()} className={btnPrimary}>
            <FaCamera aria-hidden="true" /> {result ? 'Scan another' : 'Use camera'}
          </button>
        ) : (
          <button type="button" onClick={stopCamera} className={btnGhost}>
            <FaStop aria-hidden="true" /> Stop camera
          </button>
        )}
        <label className={`${btnGhost} cursor-pointer ${busy ? 'pointer-events-none opacity-60' : ''}`}>
          <FaImage aria-hidden="true" /> {busy ? 'Reading…' : 'Scan an image'}
          <input
            type="file"
            accept="image/*"
            aria-label="Image with a QR code"
            className="sr-only"
            onChange={(e) => {
              const file = e.target.files?.[0]
              e.target.value = ''
              if (file) void scanFile(file)
            }}
          />
        </label>
      </div>

      {error && (
        <p role="alert" className="flex items-start gap-2 rounded-xl border border-rose-400/30 bg-rose-500/10 p-3 text-sm text-rose-100">
          <FaExclamationTriangle className="mt-0.5 shrink-0" aria-hidden="true" />
          {error}
        </p>
      )}

      {result && <ScanResult raw={result.raw} content={result.content} />}

      <p className="flex items-center justify-center gap-2 text-xs text-slate-400">
        <FaLock className="text-violet-400" aria-hidden="true" /> Read on your device — no image is uploaded
      </p>
    </div>
  )
}

function CopyButton({ text, label, className = btnGhost }: { text: string; label: string; className?: string }) {
  const [done, setDone] = useState(false)
  return (
    <button
      type="button"
      className={className}
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(text)
          setDone(true)
          setTimeout(() => setDone(false), 1500)
        } catch {
          // Clipboard blocked: the text is selectable on the page.
        }
      }}
    >
      {done ? <FaCheck aria-hidden="true" /> : <FaCopy aria-hidden="true" />} {done ? 'Copied!' : label}
    </button>
  )
}

function Row({ label, value, mono = false }: { label: string; value: string | null; mono?: boolean }) {
  if (!value) return null
  return (
    <div className="border-b border-white/5 py-2 last:border-0">
      <dt className="text-xs text-slate-400">{label}</dt>
      <dd className={`break-words whitespace-pre-wrap text-white ${mono ? 'font-mono text-sm' : ''}`}>{value}</dd>
    </div>
  )
}

/** A link built by us from parsed values only, never the scanned text itself. */
const telHref = (n: string) => `tel:${n.replace(/[^\d+]/g, '')}`

function mailtoHref(to: string, subject: string | null, body: string | null): string {
  const params = new URLSearchParams()
  if (subject) params.set('subject', subject)
  if (body) params.set('body', body)
  // mailto wants %20 for spaces, not +.
  const query = params.toString().replace(/\+/g, '%20')
  return `mailto:${encodeURIComponent(to)}${query ? `?${query}` : ''}`
}

function ScanResult({ raw, content }: { raw: string; content: QrContent }) {
  const [showPassword, setShowPassword] = useState(false)
  const [showRaw, setShowRaw] = useState(false)
  return (
    <section aria-label="What the QR code contains" className="rounded-2xl border border-violet-400/30 bg-violet-500/5 p-5">
      <p className="mb-3 inline-flex rounded-full bg-violet-500/20 px-3 py-1 text-xs font-bold uppercase tracking-wider text-violet-200">
        {QR_KIND_LABEL[content.kind]}
      </p>

      {content.kind === 'url' && (
        <>
          <p className="font-mono text-sm break-all text-white">{content.url}</p>
          <p className="mt-1 text-xs text-slate-400">
            Goes to <span className="font-semibold text-slate-200">{content.host}</span>
          </p>
          {content.warnings.length > 0 && (
            <ul className="mt-3 space-y-2">
              {content.warnings.map((w) => (
                <li
                  key={w}
                  className="flex items-start gap-2 rounded-xl border border-amber-400/30 bg-amber-500/10 p-3 text-xs text-amber-100"
                >
                  <FaExclamationTriangle className="mt-0.5 shrink-0" aria-hidden="true" />
                  {URL_WARNING_TEXT[w]}
                </li>
              ))}
            </ul>
          )}
          <div className="mt-4 grid gap-2 sm:grid-cols-2">
            <a href={content.url} target="_blank" rel="noopener noreferrer nofollow" className={btnPrimary}>
              Open link
            </a>
            <CopyButton text={content.url} label="Copy link" />
          </div>
        </>
      )}

      {content.kind === 'wifi' && (
        <>
          <dl>
            <Row label="Network name" value={content.ssid} />
            <Row
              label="Security"
              value={content.security === 'nopass' ? 'Open (no password)' : content.security === 'WEP' ? 'WEP (old)' : 'WPA / WPA2 / WPA3'}
            />
            {content.hidden && <Row label="Hidden network" value="Yes: add it by name in your Wi-Fi settings" />}
            {content.password && (
              <div className="py-2">
                <dt className="text-xs text-slate-400">Password</dt>
                <dd className="flex items-center gap-2">
                  <span className="min-w-0 flex-1 font-mono text-sm break-all text-white">
                    {showPassword ? content.password : '•'.repeat(Math.min(content.password.length, 16))}
                  </span>
                  <button
                    type="button"
                    onClick={() => setShowPassword((s) => !s)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    className="btn btn-sm border-0 bg-transparent text-slate-300 hover:bg-white/10 hover:text-white"
                  >
                    {showPassword ? <FaEyeSlash aria-hidden="true" /> : <FaEye aria-hidden="true" />}
                  </button>
                </dd>
              </div>
            )}
          </dl>
          <div className="mt-4 grid gap-2 sm:grid-cols-2">
            {content.password && <CopyButton text={content.password} label="Copy password" className={btnPrimary} />}
            <CopyButton text={content.ssid} label="Copy network name" />
          </div>
          <p className="mt-3 text-xs text-slate-400">To join, open your Wi-Fi settings, pick the network and paste the password.</p>
        </>
      )}

      {content.kind === 'email' && (
        <>
          <dl>
            <Row label="To" value={content.to} mono />
            <Row label="Subject" value={content.subject} />
            <Row label="Message" value={content.body} />
          </dl>
          <div className="mt-4 grid gap-2 sm:grid-cols-2">
            <a href={mailtoHref(content.to, content.subject, content.body)} className={btnPrimary}>
              Write email
            </a>
            <CopyButton text={content.to} label="Copy address" />
          </div>
        </>
      )}

      {content.kind === 'phone' && (
        <>
          <p className="font-mono text-lg text-white">{content.number}</p>
          <div className="mt-4 grid gap-2 sm:grid-cols-2">
            <a href={telHref(content.number)} className={btnPrimary}>
              Call
            </a>
            <CopyButton text={content.number} label="Copy number" />
          </div>
        </>
      )}

      {content.kind === 'sms' && (
        <>
          <dl>
            <Row label="To" value={content.number} mono />
            <Row label="Message" value={content.body} />
          </dl>
          <div className="mt-4 grid gap-2 sm:grid-cols-2">
            <a
              href={`sms:${content.number.replace(/[^\d+]/g, '')}${content.body ? `?body=${encodeURIComponent(content.body)}` : ''}`}
              className={btnPrimary}
            >
              Send text
            </a>
            <CopyButton text={content.body ?? content.number} label={content.body ? 'Copy message' : 'Copy number'} />
          </div>
        </>
      )}

      {content.kind === 'contact' && (
        <>
          <dl>
            <Row label="Name" value={content.name} />
            <Row label="Company" value={content.org} />
            <Row label="Phone" value={content.phones.join('\n') || null} mono />
            <Row label="Email" value={content.emails.join('\n') || null} mono />
            <Row label="Website" value={content.urls.join('\n') || null} mono />
          </dl>
          <div className="mt-4 grid gap-2 sm:grid-cols-2">
            <CopyButton
              text={[content.name, content.org, ...content.phones, ...content.emails, ...content.urls].filter(Boolean).join('\n')}
              label="Copy details"
              className={btnPrimary}
            />
          </div>
        </>
      )}

      {content.kind === 'geo' && (
        <>
          <dl>
            <Row label="Place" value={content.query} />
            <Row label="Coordinates" value={`${content.lat}, ${content.lon}`} mono />
          </dl>
          <div className="mt-4 grid gap-2 sm:grid-cols-2">
            <a
              href={`https://www.openstreetmap.org/?mlat=${content.lat}&mlon=${content.lon}#map=16/${content.lat}/${content.lon}`}
              target="_blank"
              rel="noopener noreferrer nofollow"
              className={btnPrimary}
            >
              Open map
            </a>
            <CopyButton text={`${content.lat}, ${content.lon}`} label="Copy coordinates" />
          </div>
        </>
      )}

      {content.kind === 'text' && (
        <>
          {content.scheme && (
            <p className="mb-3 flex items-start gap-2 rounded-xl border border-amber-400/30 bg-amber-500/10 p-3 text-xs text-amber-100">
              <FaExclamationTriangle className="mt-0.5 shrink-0" aria-hidden="true" />
              This code holds a “{content.scheme}:” link. For your safety it’s shown as text and can’t be opened from here.
            </p>
          )}
          <p className="max-h-64 overflow-auto font-mono text-sm break-words whitespace-pre-wrap text-white">{content.text}</p>
          <div className="mt-4 grid gap-2 sm:grid-cols-2">
            <CopyButton text={content.text} label="Copy text" className={btnPrimary} />
          </div>
        </>
      )}

      {content.kind !== 'text' && (
        <div className="mt-4 text-xs text-slate-400">
          <button type="button" onClick={() => setShowRaw((v) => !v)} aria-expanded={showRaw} className="cursor-pointer hover:text-white">
            {showRaw ? 'Hide the raw text' : 'Show the raw text'}
          </button>
          {/* Rendered only when asked for, so a Wi-Fi password isn't in the page until then. */}
          {showRaw && <p className="mt-2 max-h-48 overflow-auto font-mono break-words whitespace-pre-wrap text-slate-300">{raw}</p>}
        </div>
      )}
    </section>
  )
}
