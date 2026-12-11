import type { Guide } from '@jgb/core/tool-guides'
import type { ToolId } from '@jgb/core/tools'
import { router, Stack } from 'expo-router'
import type { ReactNode } from 'react'
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { useInterstitialOnOpen } from '@/lib/ads'
import { useT } from '@/lib/i18n'
import { usePushOfferOnOpen } from '@/lib/push'
import { colors, font, radius, space } from '@/theme'
import { useTool } from '@/tools'
import { AdBanner } from './AdBanner'
import { Icon } from './Icon'
import { MenuButton } from './MenuButton'
import { ToolIcon } from './ToolIcon'
import { tap } from './ui'

/**
 * The frame every tool screen shares: a native header (tool name, back button, swipe back) with an
 * ⓘ button that opens the how-to guide as a bottom sheet and the menu button, then the tool itself and, well below it,
 * one banner (src/lib/ads.ts). Opening a tool may show the capped interstitial.
 */
export function ToolScreen({ tool: id, children }: { tool: ToolId; children: ReactNode }) {
  const t = useT()
  const tool = useTool(id)
  const insets = useSafeAreaInsets()
  useInterstitialOnOpen(id)
  usePushOfferOnOpen(id)
  return (
    <>
      <Stack.Screen
        options={{
          title: tool.name,
          headerRight: () => (
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: space(2) }}>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={t('common.howToUse', { name: tool.name })}
                hitSlop={12}
                onPress={() => {
                  tap()
                  router.push({ pathname: '/guide/[tool]', params: { tool: id } })
                }}
              >
                <Icon name="circle-question" size={20} color={colors.textSoft} />
              </Pressable>
              <MenuButton />
            </View>
          ),
        }}
      />
      <ScrollView
        style={{ flex: 1, backgroundColor: colors.bg }}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        automaticallyAdjustKeyboardInsets
        contentContainerStyle={{ paddingHorizontal: space(4), paddingTop: space(2), paddingBottom: insets.bottom + space(10) }}
      >
        <View style={styles.intro}>
          <ToolIcon tool={tool} size={32} />
          <Text style={[font.small, { color: colors.textMuted, flex: 1 }]}>{tool.description}</Text>
        </View>
        {children}
        {/* Well below the tool, never next to its inputs, results or buttons. */}
        <View style={{ marginTop: space(10) }}>
          <AdBanner />
        </View>
      </ScrollView>
    </>
  )
}

/** Numbered steps + tips from the shared guides (shown in the guide sheet). */
export function GuideSteps({ guide, accent }: { guide: Guide; accent: string }) {
  return (
    <View style={{ gap: space(3) }}>
      {guide.steps.map((step, i) => (
        <View key={step.title} style={styles.step}>
          <View style={styles.stepNumber}>
            <Text style={{ color: accent, fontWeight: '900', fontSize: 14 }}>{i + 1}</Text>
          </View>
          <View style={{ flex: 1 }}>
            <Text style={{ color: colors.text, fontWeight: '700', fontSize: 16 }}>{step.title}</Text>
            <Text style={[font.small, { color: colors.textMuted, marginTop: 2 }]}>{step.text}</Text>
          </View>
        </View>
      ))}
      {guide.tips.length > 0 && (
        <View style={styles.tips}>
          {guide.tips.map((tip) => (
            <View key={tip} style={{ flexDirection: 'row', gap: space(3) }}>
              <Icon name="lightbulb" size={14} color={accent} style={{ marginTop: 3 }} />
              <Text style={[font.small, { color: colors.textMuted, flex: 1 }]}>{tip}</Text>
            </View>
          ))}
        </View>
      )}
    </View>
  )
}

const styles = StyleSheet.create({
  intro: { flexDirection: 'row', alignItems: 'center', gap: space(3), marginBottom: space(3) },
  step: { flexDirection: 'row', gap: space(4), padding: space(4), borderRadius: radius.md, backgroundColor: colors.surfaceRaised },
  stepNumber: {
    width: 30,
    height: 30,
    borderRadius: 15,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255,255,255,0.08)',
  },
  tips: { gap: space(2), padding: space(4), borderRadius: radius.md, backgroundColor: 'rgba(0,0,0,0.25)' },
})
