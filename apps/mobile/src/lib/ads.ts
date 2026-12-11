import { useEffect, useSyncExternalStore } from 'react'
import { Platform } from 'react-native'
import mobileAds, { AdEventType, AdsConsent, InterstitialAd, TestIds } from 'react-native-google-mobile-ads'
import AsyncStorage from '@react-native-async-storage/async-storage'

/**
 * Ads (AdMob), the app's side of the ads rule: banners between content
 * (never next to a tool's inputs, results or buttons, like the website's) and one interstitial at
 * most, at a natural break (opening a tool), with a frequency cap.
 *
 * Google's consent form (UMP) comes first: in the EEA, the UK and Switzerland it asks before any ad
 * is requested, elsewhere it's skipped. Ads load only once `canRequestAds` says so.
 */

/**
 * The AdMob ad-unit ids (public, like the app id). Set only in the EAS production environment
 * (app.config.ts); development and preview builds always get Google's test ids, so no real ad is
 * ever shown or clicked by us.
 */
const UNITS = {
  banner: process.env.EXPO_PUBLIC_ADMOB_BANNER ?? '',
  interstitial: process.env.EXPO_PUBLIC_ADMOB_INTERSTITIAL ?? '',
}

export const AD_UNIT = {
  banner: __DEV__ || !UNITS.banner ? TestIds.ADAPTIVE_BANNER : UNITS.banner,
  interstitial: __DEV__ || !UNITS.interstitial ? TestIds.INTERSTITIAL : UNITS.interstitial,
}

let ready = false
const listeners = new Set<() => void>()
function setReady(value: boolean) {
  ready = value
  for (const listener of listeners) listener()
}

/** Asks for consent where the law requires it, then starts the SDK. Called once, at launch. */
export async function startAds(): Promise<void> {
  if (Platform.OS === 'web') return
  try {
    const consent = await AdsConsent.gatherConsent()
    if (!consent.canRequestAds) return
  } catch {
    // The consent service didn't answer (offline): ask what it last said.
    const info = await AdsConsent.getConsentInfo().catch(() => null)
    if (!info?.canRequestAds) return
  }
  await mobileAds().initialize()
  setReady(true)
  loadInterstitial()
}

/** Whether ads may be requested now (consent given or not needed, SDK started). */
export function useAdsReady(): boolean {
  return useSyncExternalStore(
    (listener) => {
      listeners.add(listener)
      return () => listeners.delete(listener)
    },
    () => ready,
    () => false,
  )
}

/** The consent form again, for "Privacy options" (shown only where the law asks for it). */
export async function privacyOptionsRequired(): Promise<boolean> {
  const info = await AdsConsent.getConsentInfo().catch(() => null)
  return info?.privacyOptionsRequirementStatus === 'REQUIRED'
}
export const showPrivacyOptions = () => AdsConsent.showPrivacyOptionsForm()

// ---------------------------------------------------------------------------
// The interstitial: only when a tool opens (a natural break, before anything is typed), never in
// the first minute, at most once every 5 minutes, and only on every third tool opened.

const FIRST_AFTER_MS = 60_000
const EVERY_MS = 5 * 60_000
const EVERY_OPENS = 3

// The minute counts from each launch; the last interstitial's time is kept on the device, so
// restarting the app never shows them more often than every 5 minutes.
const LAST_SHOWN_KEY = 'ads.interstitial.lastShown'
let startedAt = 0
let lastShown = Number.POSITIVE_INFINITY // until the stored time is read, show nothing
let opens = 0
let interstitial: InterstitialAd | null = null
let loaded = false

function loadInterstitial() {
  // The clock starts when ads start (no timers or clock reads at module load).
  if (!startedAt) {
    startedAt = Date.now()
    AsyncStorage.getItem(LAST_SHOWN_KEY)
      .then((stored) => {
        const time = Number(stored)
        // A time in the future (the clock was changed) counts as now.
        lastShown = stored !== null && Number.isFinite(time) ? Math.min(time, Date.now()) : 0
      })
      .catch(() => {
        lastShown = 0
      })
  }
  interstitial = InterstitialAd.createForAdRequest(AD_UNIT.interstitial)
  loaded = false
  interstitial.addAdEventListener(AdEventType.LOADED, () => {
    loaded = true
  })
  interstitial.addAdEventListener(AdEventType.CLOSED, () => loadInterstitial())
  interstitial.addAdEventListener(AdEventType.ERROR, () => {
    loaded = false
  })
  interstitial.load()
}

/** Called when a tool screen opens. Shows the interstitial only when every rule above allows it. */
export function maybeShowInterstitial(): void {
  opens += 1
  const now = Date.now()
  if (!ready || !loaded || !interstitial) return
  if (now - startedAt < FIRST_AFTER_MS || now - lastShown < EVERY_MS || opens % EVERY_OPENS !== 0) return
  lastShown = now
  AsyncStorage.setItem(LAST_SHOWN_KEY, String(now)).catch(() => {})
  loaded = false
  void interstitial.show().catch(() => loadInterstitial())
}

/** For a tool screen: once per screen opened, maybe the interstitial. */
export function useInterstitialOnOpen(toolId: string): void {
  useEffect(() => maybeShowInterstitial(), [toolId])
}
