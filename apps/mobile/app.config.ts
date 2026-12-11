import type { ConfigContext, ExpoConfig } from 'expo/config'
import { withAndroidManifest } from 'expo/config-plugins'
import { existsSync } from 'node:fs'

/**
 * app.json, plus the AdMob ids from EAS environment variables, set only in the production
 * environment (they aren't secret, but they're the maintainer's account, changed without a code change):
 * ADMOB_ANDROID_APP_ID for the app, and EXPO_PUBLIC_ADMOB_BANNER / EXPO_PUBLIC_ADMOB_INTERSTITIAL for
 * the ad units (src/lib/ads.ts). Without them (development, preview, emulators): Google's sample app
 * id and test ads only.
 */
const TEST_APP_ID = { android: 'ca-app-pub-3940256099942544~3347511713', ios: 'ca-app-pub-3940256099942544~1458002511' }

export default ({ config }: ConfigContext): ExpoConfig => {
  const name = config.name ?? 'Tools'
  const slug = config.slug ?? 'jgb-tools'
  const adsOptions = {
    androidAppId: process.env.ADMOB_ANDROID_APP_ID || TEST_APP_ID.android,
    iosAppId: process.env.ADMOB_IOS_APP_ID || TEST_APP_ID.ios,
  }
  const plugins = (config.plugins ?? []).map((plugin): NonNullable<ExpoConfig['plugins']>[number] => {
    if (!Array.isArray(plugin) || plugin[0] !== 'react-native-google-mobile-ads') return plugin
    const options: unknown = plugin[1]
    return [plugin[0], typeof options === 'object' && options !== null ? { ...options, ...adsOptions } : adsOptions]
  })
  // Firebase Cloud Messaging for push notes (src/lib/push.ts): google-services.json comes from EAS
  // (a file environment variable, GOOGLE_SERVICES_JSON) or a local copy; it is never committed.
  // Without it the build still works, with push turned off.
  const googleServicesFile =
    process.env.GOOGLE_SERVICES_JSON ?? (existsSync('./google-services.json') ? './google-services.json' : undefined)
  const android = googleServicesFile ? { ...config.android, googleServicesFile } : config.android
  return withOptionalPortrait({ ...config, name, slug, plugins, android })
}

/**
 * Phones stay in portrait (`orientation: portrait`), but Google Play reads that lock as the
 * `android.hardware.screen.portrait` feature being required, which hides the app from some
 * tablets and Chromebooks. Declaring it optional keeps the app listed there.
 */
function withOptionalPortrait(config: ExpoConfig): ExpoConfig {
  return withAndroidManifest(config, (mod) => {
    const manifest = mod.modResults.manifest
    const features = (manifest['uses-feature'] ??= [])
    const feature = 'android.hardware.screen.portrait'
    const existing = features.find((f) => f.$['android:name'] === feature)
    if (existing) existing.$['android:required'] = 'false'
    else features.push({ $: { 'android:name': feature, 'android:required': 'false' } })
    return mod
  })
}
