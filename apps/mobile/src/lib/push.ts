import type { SiteLocale as Locale } from '@jgb/core/site-locales'
import AsyncStorage from '@react-native-async-storage/async-storage'
import Constants from 'expo-constants'
import * as Notifications from 'expo-notifications'
import { AndroidImportance } from 'expo-notifications'
import { router } from 'expo-router'
import { useEffect, useSyncExternalStore } from 'react'
import { Platform } from 'react-native'
import { rpc } from './api'
import { useI18n } from './i18n'
import { INITIAL_PUSH_STATE, needsRegister, noteRoute, parsePushState, PUSH_KEY, type PushState, shouldOffer } from './push-core'

/**
 * The app's push notes: a short note when a new tool or language ships, at most
 * once a week, sent by the website's daily cron (apps/web/src/server/push-round.server.ts) through
 * Expo's push service. Off until the person says yes: offered once, when the second tool opens, and
 * switched in Settings. Only the Expo push token and the app's language go to our server
 * (push.register); turning notes off deletes them there (push.unregister).
 */

/** The Android channel; the server sends to it (PUSH_CHANNEL in push-round.server.ts). */
const CHANNEL = 'news'
const PROJECT_ID: string | undefined = Constants.expoConfig?.extra?.eas?.projectId
const PLATFORM = Platform.OS === 'ios' ? 'ios' : 'android'
const SUPPORTED = Platform.OS === 'android' || Platform.OS === 'ios'

export type PushStatus = 'on' | 'off' | 'blocked'

let state: PushState = INITIAL_PUSH_STATE
/** The phone's own setting: false once it says notifications are refused. */
let allowed = true
let loading: Promise<void> | null = null
const listeners = new Set<() => void>()
const emit = () => listeners.forEach((l) => l())

// Read on first use, not at module load.
function load(): Promise<void> {
  loading ??= AsyncStorage.getItem(PUSH_KEY)
    .then((raw) => {
      state = parsePushState(raw)
      emit()
    })
    .catch(() => {})
  return loading
}

function save(next: PushState) {
  state = next
  emit()
  AsyncStorage.setItem(PUSH_KEY, JSON.stringify(next)).catch(() => {})
}

function status(): PushStatus {
  if (state.choice !== 'on') return 'off'
  return allowed ? 'on' : 'blocked'
}

/** The current status, for the Settings row. */
export function usePushStatus(): PushStatus {
  useEffect(() => void load(), [])
  return useSyncExternalStore(
    (l) => {
      listeners.add(l)
      return () => listeners.delete(l)
    },
    status,
    status,
  )
}

/** The channel the notes arrive in, named in the app's language (Android shows it in Settings). */
async function ensureChannel(name: string) {
  if (Platform.OS === 'android') await Notifications.setNotificationChannelAsync(CHANNEL, { name, importance: AndroidImportance.DEFAULT })
}

async function expoToken(): Promise<string> {
  return (await Notifications.getExpoPushTokenAsync({ projectId: PROJECT_ID })).data
}

async function register(token: string, locale: Locale, now = Date.now()) {
  await rpc.push.register({ token, locale, platform: PLATFORM })
  save({ ...state, token, locale, syncedAt: now })
}

/**
 * Turn the notes on: asks the phone's permission (the system dialog, Android 13+ and iOS), then
 * registers. 'blocked' when the phone refuses (the person said no, or turned them off in its settings).
 */
export async function turnOnPush(locale: Locale, channelName: string): Promise<PushStatus> {
  if (!SUPPORTED) return 'off'
  await load()
  await ensureChannel(channelName)
  let permission = await Notifications.getPermissionsAsync()
  if (!permission.granted && permission.canAskAgain) permission = await Notifications.requestPermissionsAsync()
  allowed = permission.granted
  save({ ...state, choice: permission.granted ? 'on' : 'off', offered: true })
  if (!permission.granted) {
    emit()
    return permission.canAskAgain ? 'off' : 'blocked'
  }
  // A failed call is retried by the next sync (syncedAt stays empty).
  try {
    await register(await expoToken(), locale)
  } catch {
    save({ ...state, syncedAt: null })
  }
  return 'on'
}

/** Turn the notes off: the server forgets the token (retried on the next launch if offline). */
export async function turnOffPush(): Promise<void> {
  await load()
  save({ ...state, choice: 'off', offered: true })
  await forgetToken()
}

async function forgetToken() {
  const token = state.token
  if (!token) return
  try {
    await rpc.push.unregister({ token })
    save({ ...state, token: null, locale: null, syncedAt: null })
  } catch {
    // Kept: the next sync tries again.
  }
}

/**
 * On launch and when the language changes: finish a pending turn-off, notice a permission taken
 * away in the phone's settings, and refresh the registration when the token or language changed
 * (or once a day, so the server keeps the phone).
 */
export async function syncPush(locale: Locale, channelName: string): Promise<void> {
  if (!SUPPORTED) return
  await load()
  if (state.choice !== 'on') return forgetToken()
  await ensureChannel(channelName)
  const permission = await Notifications.getPermissionsAsync()
  allowed = permission.granted
  emit()
  if (!permission.granted) return forgetToken()
  const token = await expoToken()
  if (needsRegister(state, token, locale, Date.now())) await register(token, locale)
}

/** The app's push notes for the whole app: keeps the registration fresh and opens tapped notes. */
export function usePush(knownRoutes: readonly string[], enabled: boolean): void {
  const { locale, t } = useI18n()
  const channelName = t('push.channel')

  useEffect(() => {
    if (!SUPPORTED || !enabled) return
    void syncPush(locale, channelName).catch(() => {})
    // The token can change (rarely): register the new one.
    const sub = Notifications.addPushTokenListener(() => void syncPush(locale, channelName).catch(() => {}))
    return () => sub.remove()
  }, [enabled, locale, channelName])

  const response = Notifications.useLastNotificationResponse()
  useEffect(() => {
    if (!enabled || !response || response.actionIdentifier !== Notifications.DEFAULT_ACTION_IDENTIFIER) return
    router.push(noteRoute(response.notification.request.content.data?.url, knownRoutes) as '/')
    void Notifications.clearLastNotificationResponseAsync().catch(() => {})
  }, [enabled, response, knownRoutes])
}

/** Notes show while the app is open too (a banner and the notification list). Call once. */
export function setupPushHandler(): void {
  if (!SUPPORTED) return
  Notifications.setNotificationHandler({
    handleNotification: async () => ({ shouldShowBanner: true, shouldShowList: true, shouldPlaySound: false, shouldSetBadge: false }),
  })
}

let opens = 0

/** Whether the offer (components/PushOffer.tsx) is showing. */
let offerShown = false
const offerListeners = new Set<() => void>()
const setOffer = (shown: boolean) => {
  offerShown = shown
  offerListeners.forEach((l) => l())
}

export function usePushOfferShown(): boolean {
  return useSyncExternalStore(
    (l) => {
      offerListeners.add(l)
      return () => offerListeners.delete(l)
    },
    () => offerShown,
  )
}

/** The answer to the offer: "Turn on" asks the phone; "Not now" (or Back) leaves it off. */
export function answerPushOffer(yes: boolean, locale: Locale, channelName: string): void {
  setOffer(false)
  if (yes) void turnOnPush(locale, channelName).catch(() => {})
}

/** For a tool screen: on the second tool opened, offer the notes once. */
export function usePushOfferOnOpen(toolId: string): void {
  useEffect(() => {
    if (!SUPPORTED) return
    opens += 1
    const open = opens
    void load().then(() => {
      if (!shouldOffer(state, open)) return
      save({ ...state, offered: true })
      setOffer(true)
    })
    // Once per tool screen opened.
  }, [toolId])
}
