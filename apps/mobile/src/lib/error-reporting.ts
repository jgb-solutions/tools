import { isNoise, toErrorReport } from '@jgb/core/error-scrub'
import Constants from 'expo-constants'
import { Platform } from 'react-native'
import { rpc } from './api'

/**
 * Error reports, in release builds only (never while developing). Same privacy rules as the website
 * (@jgb/core/error-scrub): the error, the app version and the platform; nothing typed into a tool,
 * no device name, no user id. Sent to the website's `errors.report` procedure, which writes them to
 * the server's logs (Cloudflare Workers Logs). At most 10 per app session.
 *
 * Imported first thing in index.ts so startup errors are caught too. React Native hands every
 * uncaught error (render errors included) to ErrorUtils' global handler; ours reports it, then
 * passes it on unchanged.
 */
const MAX_PER_SESSION = 10
let reported = 0

export function reportError(error: unknown) {
  if (__DEV__ || reported >= MAX_PER_SESSION) return
  const report = toErrorReport(error, {
    source: 'app',
    path: null,
    release: Constants.expoConfig?.version ?? null,
    platform: `${Platform.OS} ${Platform.Version}`,
  })
  if (isNoise(report)) return
  reported++
  rpc.errors.report([report]).catch(() => {
    // Offline: the app works the same without it.
  })
}

const previous = ErrorUtils.getGlobalHandler()
ErrorUtils.setGlobalHandler((error, isFatal) => {
  reportError(error)
  previous(error, isFatal)
})
