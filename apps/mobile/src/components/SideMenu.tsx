import { LOCALE_NAMES } from '@jgb-solutions/kit/i18n'
import { BRAND_COLORS } from '@jgb/core/brand'
import Constants from 'expo-constants'
import { router } from 'expo-router'
import { useEffect, useMemo, useRef, useState, type ComponentRef } from 'react'
import {
  AccessibilityInfo,
  Animated,
  BackHandler,
  Easing,
  Linking,
  Modal,
  PanResponder,
  Pressable,
  ScrollView,
  Switch,
  Text,
  useWindowDimensions,
  View,
} from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { Group, Row, RowIcon } from '@/components/List'
import { Logo } from '@/components/Logo'
import { privacyOptionsRequired, showPrivacyOptions, useAdsReady } from '@/lib/ads'
import { useI18n } from '@/lib/i18n'
import { openSitePage, openWeb, PLAY_LISTING } from '@/lib/links'
import { closeMenu, useMenuOpen } from '@/lib/menu'
import { turnOffPush, turnOnPush, usePushStatus } from '@/lib/push'
import { colors, font, space } from '@/theme'

/**
 * The side menu (the app shell shared by our apps): it slides
 * in from the right over everything, tab bar included, from the button at the right of every header.
 * Settings: Language, About, Privacy, Ad privacy options (where required) and Rate.
 * Plain React Native (Modal, Animated, PanResponder), so it reaches the store build as an update. No
 * edge swipe to open it: that would fight the system's back gesture.
 */
export function SideMenu() {
  const isOpen = useMenuOpen()
  const { width } = useWindowDimensions()
  const insets = useSafeAreaInsets()
  const { t } = useI18n()
  const panelWidth = Math.min(340, Math.round(width * 0.86))
  // Animated values live in state, made once (the React Compiler forbids reading refs while rendering).
  const [x] = useState(() => new Animated.Value(340))
  const [fade] = useState(() => new Animated.Value(0))
  // Stays mounted while the closing slide plays; opening mounts it at once.
  const [shown, setShown] = useState(false)
  if (isOpen && !shown) setShown(true)
  const [reduceMotion, setReduceMotion] = useState(false)
  // What to do once the closing slide has finished (navigating during it can drop the push on iOS).
  const after = useRef<(() => void) | null>(null)
  const headerRef = useRef<ComponentRef<typeof View>>(null)

  useEffect(() => {
    void AccessibilityInfo.isReduceMotionEnabled().then(setReduceMotion)
    const sub = AccessibilityInfo.addEventListener('reduceMotionChanged', setReduceMotion)
    return () => sub.remove()
  }, [])

  useEffect(() => {
    if (!shown) return
    if (isOpen) {
      x.setValue(reduceMotion ? 0 : panelWidth)
      Animated.parallel([
        Animated.timing(x, { toValue: 0, duration: reduceMotion ? 0 : 240, easing: Easing.out(Easing.cubic), useNativeDriver: true }),
        Animated.timing(fade, { toValue: 1, duration: reduceMotion ? 120 : 240, useNativeDriver: true }),
      ]).start(() => {
        if (headerRef.current) AccessibilityInfo.sendAccessibilityEvent(headerRef.current, 'focus')
      })
    } else {
      Animated.parallel([
        Animated.timing(x, {
          toValue: reduceMotion ? 0 : panelWidth,
          duration: reduceMotion ? 0 : 200,
          easing: Easing.in(Easing.cubic),
          useNativeDriver: true,
        }),
        Animated.timing(fade, { toValue: 0, duration: reduceMotion ? 120 : 200, useNativeDriver: true }),
      ]).start(() => {
        setShown(false)
        const next = after.current
        after.current = null
        next?.()
      })
    }
  }, [fade, isOpen, panelWidth, reduceMotion, shown, x])

  useEffect(() => {
    if (!isOpen) return
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      closeMenu()
      return true
    })
    return () => sub.remove()
  }, [isOpen])

  // Swipe the panel right to close it; a short swipe springs back.
  const pan = useMemo(
    () =>
      PanResponder.create({
        onMoveShouldSetPanResponder: (_, g) => g.dx > 8 && Math.abs(g.dx) > Math.abs(g.dy) * 1.5,
        onPanResponderMove: (_, g) => x.setValue(Math.max(0, g.dx)),
        onPanResponderRelease: (_, g) => {
          if (g.dx > panelWidth * 0.3 || g.vx > 0.5) closeMenu()
          else Animated.spring(x, { toValue: 0, useNativeDriver: true, bounciness: 0 }).start()
        },
        onPanResponderTerminate: () => Animated.spring(x, { toValue: 0, useNativeDriver: true, bounciness: 0 }).start(),
      }),
    [panelWidth, x],
  )

  /** Closes the menu, then does `action`. */
  const choose = (action: () => void) => {
    after.current = action
    closeMenu()
  }

  return (
    <Modal visible={shown} transparent animationType="none" statusBarTranslucent navigationBarTranslucent onRequestClose={closeMenu}>
      <View style={{ flex: 1 }}>
        <Animated.View
          style={{ position: 'absolute', top: 0, right: 0, bottom: 0, left: 0, backgroundColor: 'rgba(0,0,0,0.6)', opacity: fade }}
        >
          <Pressable accessibilityRole="button" accessibilityLabel={t('common.close')} onPress={closeMenu} style={{ flex: 1 }} />
        </Animated.View>
        <Animated.View
          {...pan.panHandlers}
          accessibilityViewIsModal
          accessibilityLabel={t('menu.title')}
          onAccessibilityEscape={closeMenu}
          style={{
            position: 'absolute',
            top: 0,
            bottom: 0,
            right: 0,
            width: panelWidth,
            backgroundColor: colors.bg,
            borderTopLeftRadius: 20,
            borderBottomLeftRadius: 20,
            borderLeftWidth: 1,
            borderLeftColor: colors.border,
            paddingTop: insets.top + space(3),
            opacity: reduceMotion ? fade : 1,
            transform: [{ translateX: x }],
          }}
        >
          <MenuContent choose={choose} headerRef={headerRef} bottom={insets.bottom} />
        </Animated.View>
      </View>
    </Modal>
  )
}

function MenuContent({
  choose,
  headerRef,
  bottom,
}: {
  choose: (action: () => void) => void
  headerRef: React.RefObject<ComponentRef<typeof View> | null>
  bottom: number
}) {
  const { t, locale } = useI18n()
  const adsReady = useAdsReady()
  const push = usePushStatus()
  const togglePush = () => {
    // Blocked in the phone's settings: only the phone can let them through again.
    if (push === 'blocked') return void Linking.openSettings().catch(() => undefined)
    if (push === 'on') return void turnOffPush().catch(() => undefined)
    void turnOnPush(locale, t('push.channel')).then((status) => {
      if (status === 'blocked') void Linking.openSettings().catch(() => undefined)
    })
  }
  const version = t('about.version', { version: Constants.expoConfig?.version ?? '1.0.0' })
  // Where the law asks for it (EEA, UK, Switzerland), Google's consent form can be opened again here.
  const [privacyOptions, setPrivacyOptions] = useState(false)
  useEffect(() => {
    // Asked when the menu opens, and again once ads start (the consent form may only just have answered).
    void privacyOptionsRequired().then(setPrivacyOptions)
  }, [adsReady])

  return (
    <ScrollView
      contentContainerStyle={{ flexGrow: 1, paddingHorizontal: space(3), paddingBottom: bottom + space(4) }}
      showsVerticalScrollIndicator={false}
    >
      <View
        ref={headerRef}
        accessible
        accessibilityRole="header"
        accessibilityLabel={`${t('menu.title')}. Tools`}
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          paddingHorizontal: space(1),
          paddingVertical: space(3),
          marginBottom: space(3),
        }}
      >
        {/* One mark per screen: the logo alone, the version at the very bottom. */}
        <Logo height={26} />
      </View>

      <Group title={t('menu.title')}>
        <Row
          leading={<RowIcon name="language" color="#6366f1" />}
          title={t('language.title')}
          subtitle={LOCALE_NAMES[locale]}
          onPress={() => choose(() => router.push('/language'))}
        />
        {process.env.EXPO_OS === 'web' ? null : (
          <Row
            leading={<RowIcon name="bell" color="#f43f5e" />}
            title={t('push.setting')}
            subtitle={t(`push.${push}`)}
            accessibilityRole="switch"
            selected={push === 'on'}
            chevron={false}
            onPress={togglePush}
            trailing={
              <View pointerEvents="none">
                <Switch
                  value={push === 'on'}
                  trackColor={{ true: BRAND_COLORS.orange }}
                  accessibilityElementsHidden
                  importantForAccessibility="no-hide-descendants"
                />
              </View>
            }
          />
        )}
        <Row
          leading={<RowIcon name="circle-info" color="#0ea5e9" />}
          title={t('menu.about')}
          onPress={() => choose(() => router.push('/about'))}
        />
        <Row
          leading={<RowIcon name="shield-halved" color="#22c55e" />}
          title={t('about.privacy')}
          accessibilityRole="link"
          onPress={() => choose(() => void openSitePage('/privacy'))}
        />
        {privacyOptions ? (
          <Row
            leading={<RowIcon name="user-shield" color="#a855f7" />}
            title={t('about.adPrivacy')}
            onPress={() => choose(() => void showPrivacyOptions().catch(() => undefined))}
          />
        ) : null}
        {process.env.EXPO_OS === 'android' ? (
          <Row
            leading={<RowIcon name="star" color={BRAND_COLORS.orange} />}
            title={t('menu.rate')}
            accessibilityRole="link"
            onPress={() => choose(() => void Linking.openURL(PLAY_LISTING.app).catch(() => openWeb(PLAY_LISTING.web)))}
          />
        ) : null}
      </Group>

      <Text style={[font.tiny, { color: colors.textFaint, textAlign: 'center', marginTop: 'auto', paddingTop: space(6) }]}>{version}</Text>
    </ScrollView>
  )
}
