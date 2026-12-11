import * as WebBrowser from 'expo-web-browser'
import { Linking } from 'react-native'
import { BRAND_COLORS } from '@jgb/core/brand'
import { colors } from '@/theme'

/** The website. Policy pages always open the live site, even when the API points elsewhere in development. */
export const WEBSITE = 'https://tools.jgb.solutions'
export const PARENT_SITE = 'https://jgb.solutions'
export const SUPPORT_EMAIL = 'services@jgb.solutions'

/** Open a page in the in-app browser (Safari View Controller / Chrome Custom Tabs), styled dark. */
export function openWeb(url: string) {
  // Web pages only: never another scheme (intent:, javascript:, file:), even through the fallback.
  if (!/^https?:\/\//i.test(url)) return Promise.resolve()
  return WebBrowser.openBrowserAsync(url, {
    controlsColor: BRAND_COLORS.orange,
    toolbarColor: colors.bg,
    dismissButtonStyle: 'close',
    presentationStyle: WebBrowser.WebBrowserPresentationStyle.PAGE_SHEET,
  }).catch(() => Linking.openURL(url))
}

export const openSitePage = (path: string) => openWeb(WEBSITE + path)

export const emailSupport = (subject?: string) =>
  Linking.openURL(`mailto:${SUPPORT_EMAIL}${subject ? `?subject=${encodeURIComponent(subject)}` : ''}`)

/** The app's Play Store listing: the store app first, the web page if it isn't there. */
export const PLAY_LISTING = {
  app: 'market://details?id=solutions.jgb.tools',
  web: 'https://play.google.com/store/apps/details?id=solutions.jgb.tools',
} as const
