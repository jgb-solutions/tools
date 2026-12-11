import { BRAND_COLORS } from '@jgb/core/brand'
import { DarkTheme, Stack, ThemeProvider } from 'expo-router'
import * as SplashScreen from 'expo-splash-screen'
import { StatusBar } from 'expo-status-bar'
import { useEffect } from 'react'
import { PushOffer } from '@/components/PushOffer'
import { SideMenu } from '@/components/SideMenu'
import { startAds } from '@/lib/ads'
import { I18nProvider, useI18n } from '@/lib/i18n'
import { setupPushHandler, usePush } from '@/lib/push'
import { colors } from '@/theme'

// The splash screen stays up until the stored language is read, so nothing shows in the wrong language.
void SplashScreen.preventAutoHideAsync().catch(() => {})
// Push notes show while the app is open too.
setupPushHandler()

// Every tool screen sits behind the language choice too: a deep link (jgbtools://qr) on a fresh
// install must land on the welcome screen, not on a tool. Routes not named here are never guarded.
const TOOL_SCREENS = [
  'image-compressor',
  'is-it-down',
  'link-preview',
  'my-ip',
  'password-generator',
  'qr',
  'text',
  'thumbnail',
  'word-counter',
] as const

// Where a tapped push note may lead: a tool, the language screen, or home (anything else).
const NOTE_ROUTES = ['/', '/language', '/about', ...TOOL_SCREENS.map((name) => `/${name}`)]

const theme = {
  ...DarkTheme,
  colors: { ...DarkTheme.colors, primary: BRAND_COLORS.orange, background: colors.bg, card: colors.bg, border: colors.border },
}

/**
 * App navigation: a native stack. (main) holds the bottom tabs (Tools, Guides); each tool is
 * pushed on top with a native header (title, back button, swipe back); guides open as a native
 * bottom sheet. Settings (SideMenu, a side menu) opens over all of it from the gear
 * in every header; About and Language are pushed from it. On first launch only the language screen (welcome) is reachable, until one is chosen.
 */
function RootLayout() {
  return (
    <I18nProvider>
      <AppStack />
    </I18nProvider>
  )
}

function AppStack() {
  const { ready, needsChoice, t } = useI18n()
  useEffect(() => {
    if (ready) void SplashScreen.hideAsync().catch(() => {})
  }, [ready])
  // Google's consent form (where required), then the ads SDK; once, after the language is chosen,
  // so the form never covers the first-launch screen.
  useEffect(() => {
    if (ready && !needsChoice) void startAds()
  }, [ready, needsChoice])
  // Keeps the push registration fresh and opens tapped notes (only once a language is chosen).
  usePush(NOTE_ROUTES, ready && !needsChoice)
  if (!ready) return null
  return (
    <ThemeProvider value={theme}>
      <StatusBar style="light" />
      <Stack
        screenOptions={{
          headerStyle: { backgroundColor: colors.bg },
          headerTintColor: '#fff',
          headerTitleStyle: { fontWeight: '700' },
          headerShadowVisible: false,
          headerBackButtonDisplayMode: 'minimal',
          contentStyle: { backgroundColor: colors.bg },
        }}
      >
        <Stack.Protected guard={needsChoice}>
          <Stack.Screen name="welcome" options={{ headerShown: false }} />
        </Stack.Protected>
        <Stack.Protected guard={!needsChoice}>
          <Stack.Screen name="(main)" options={{ headerShown: false }} />
          <Stack.Screen name="language" options={{ title: t('language.title') }} />
          <Stack.Screen name="about" options={{ title: t('menu.about') }} />
          {TOOL_SCREENS.map((name) => (
            <Stack.Screen key={name} name={name} />
          ))}
          <Stack.Screen
            name="guide/[tool]"
            options={{
              presentation: 'formSheet',
              headerShown: false,
              sheetAllowedDetents: [0.6, 1],
              sheetGrabberVisible: true,
              sheetCornerRadius: 24,
              contentStyle: { backgroundColor: colors.surface },
            }}
          />
        </Stack.Protected>
      </Stack>
      {needsChoice ? null : <SideMenu />}
      {needsChoice ? null : <PushOffer />}
    </ThemeProvider>
  )
}

export default RootLayout
