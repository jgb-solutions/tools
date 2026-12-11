import * as React from 'react'
import { waitForConsent } from '@/lib/ad-consent'
import { cancelAd, requestAd } from '@/lib/ad-request'
import { firstInteraction } from '@/lib/first-interaction'
import { useT } from '@/lib/i18n'
import { SITE } from '@/site'

declare global {
  interface Window {
    /** AdSense's queue: we only ever push Google's documented `{}` (lib/ad-request). */
    adsbygoogle?: Array<Record<string, never>>
  }
}

const ADSENSE_SCRIPT = `https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${SITE.adsense.client}`

let scriptLoaded = () => {}
/**
 * Settles once the AdSense script has loaded and its consent message has an answer
 * (src/lib/ad-consent.ts). A blocked script never settles it, so nothing is asked for.
 */
const consent = new Promise<void>((resolve) => (scriptLoaded = resolve)).then(() => waitForConsent())

/** Adds the AdSense script to the page once. Google's consent message for EEA/UK/Swiss visitors comes with it. */
function loadAdSense() {
  // Already on the page (added by another slot): its load settles `consent` (or already has).
  if (document.querySelector(`script[src="${ADSENSE_SCRIPT}"]`)) return
  const script = document.createElement('script')
  script.src = ADSENSE_SCRIPT
  script.async = true
  script.crossOrigin = 'anonymous'
  script.onload = scriptLoaded
  document.head.appendChild(script)
}

/**
 * Runs `fn` once the browser is idle (or 3 s later where requestIdleCallback is missing). Not after
 * the page's load event, which can come many seconds late on a phone.
 */
function whenIdle(fn: () => void) {
  if ('requestIdleCallback' in window) window.requestIdleCallback(fn, { timeout: 5000 })
  else setTimeout(fn, 3000)
}

/**
 * One display ad: a box the full width of its column (up to the page's
 * content width), 280 px tall on phones and 250 px from `sm`, reserved before anything loads so
 * the page never jumps (Google's "exact size per screen width" setup, so no data-ad-format: the
 * ad fits the box). The height wins over AdSense's own, which drops to 0 px when it has no ad.
 *
 * Loading: after the visitor's first scroll, touch, click or key press the
 * AdSense script (with Google's consent message) is added once the browser is idle, and each slot
 * is watched. A slot is filled when it comes near the screen and the consent message has an
 * answer, or has stayed silent for 2 s (src/lib/ad-consent.ts). The request is Google's documented
 * `push({})`, made only when this slot's <ins> (or one of ours above it) is the first unfilled one on
 * the page, so Google's page-level unit can't take it (src/lib/ad-request.ts). A slot already
 * filled is never asked for again.
 *
 * Ads only run in the production build (like analytics and error reports; see `__PRODUCTION__`).
 * Elsewhere (dev, preview, E2E) the same box stands in, marked "Ad space".
 */
export function AdSlot({ slot = SITE.adsense.displaySlot, className = '' }: { slot?: string; className?: string }) {
  const t = useT()
  const adRef = React.useRef<HTMLModElement>(null)

  React.useEffect(() => {
    const ad = adRef.current
    if (!__PRODUCTION__ || !ad) return
    let cancelled = false
    const observer = new IntersectionObserver(
      (entries) => {
        if (!entries.some((entry) => entry.isIntersecting)) return
        observer.disconnect()
        // A slot gone meanwhile (the visitor moved on) asks for nothing.
        void consent.then(() => {
          if (ad.isConnected && !cancelled) requestAd(ad)
        })
      },
      { rootMargin: '300px 0px' },
    )
    void firstInteraction(window).then(() => {
      if (cancelled) return
      whenIdle(loadAdSense)
      observer.observe(ad)
    })
    return () => {
      cancelled = true
      observer.disconnect()
      cancelAd(ad)
    }
  }, [])

  const box = 'block !h-[280px] w-full overflow-hidden rounded-xl bg-white/[0.03] sm:!h-[250px]'
  return (
    <aside aria-label={t('ads.advertisement')} className={`mx-auto flex w-full max-w-4xl flex-col gap-1.5 ${className}`} data-ad-slot-box>
      <span className="text-[11px] font-medium uppercase tracking-wider text-slate-400">{t('ads.advertisement')}</span>
      {__PRODUCTION__ ? (
        <ins ref={adRef} className={`adsbygoogle ${box}`} data-ad-client={SITE.adsense.client} data-ad-slot={slot} data-tools-ad />
      ) : (
        <div className={`${box} flex items-center justify-center border border-dashed border-white/15 text-xs text-slate-500`}>
          Ad space
        </div>
      )}
    </aside>
  )
}
