import { useEffect, useRef, type ComponentRef } from 'react'
import { AccessibilityInfo, Modal, Pressable, Text, View } from 'react-native'
import { useI18n } from '@/lib/i18n'
import { answerPushOffer, usePushOfferShown } from '@/lib/push'
import { alpha, colors, font, radius, space } from '@/theme'
import { Icon } from './Icon'
import { Button } from './ui'

const BELL = '#f43f5e'

/**
 * The push offer, in the app's own look (not Android's grey system alert): a dark card, the bell
 * from Settings, our buttons. Shown once, when the second tool opens (usePushOfferOnOpen).
 * Back or a tap outside counts as "Not now".
 */
export function PushOffer() {
  const shown = usePushOfferShown()
  const { locale, t } = useI18n()
  const titleRef = useRef<ComponentRef<typeof Text>>(null)

  useEffect(() => {
    if (!shown) return
    const id = setTimeout(() => {
      if (titleRef.current) AccessibilityInfo.sendAccessibilityEvent(titleRef.current, 'focus')
    }, 150)
    return () => clearTimeout(id)
  }, [shown])

  if (!shown) return null
  const answer = (yes: boolean) => answerPushOffer(yes, locale, t('push.channel'))

  return (
    <Modal visible transparent animationType="fade" statusBarTranslucent navigationBarTranslucent onRequestClose={() => answer(false)}>
      <View style={{ flex: 1, justifyContent: 'center', padding: space(6) }}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t('push.offerNo')}
          onPress={() => answer(false)}
          style={{ position: 'absolute', top: 0, right: 0, bottom: 0, left: 0, backgroundColor: 'rgba(2,6,23,0.75)' }}
        />
        <View
          accessibilityViewIsModal
          onAccessibilityEscape={() => answer(false)}
          style={{
            alignSelf: 'center',
            width: '100%',
            maxWidth: 420,
            padding: space(6),
            gap: space(3),
            borderRadius: radius.xl,
            borderCurve: 'continuous',
            backgroundColor: colors.surface,
            borderWidth: 1,
            borderColor: colors.borderStrong,
          }}
        >
          <View
            style={{
              width: 56,
              height: 56,
              borderRadius: radius.md,
              alignItems: 'center',
              justifyContent: 'center',
              backgroundColor: alpha(BELL, 0.16),
              marginBottom: space(1),
            }}
          >
            <Icon name="bell" size={24} color={BELL} />
          </View>
          <Text ref={titleRef} accessibilityRole="header" style={[font.heading, { color: colors.text }]}>
            {t('push.offerTitle')}
          </Text>
          <Text style={[font.body, { color: colors.textMuted }]}>{t('push.offerText')}</Text>
          <View style={{ gap: space(2), paddingTop: space(3) }}>
            <Button title={t('push.offerYes')} icon="bell" onPress={() => answer(true)} />
            <Button title={t('push.offerNo')} variant="ghost" onPress={() => answer(false)} />
          </View>
        </View>
      </View>
    </Modal>
  )
}
