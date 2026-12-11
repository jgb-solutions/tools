import { localizedGuide } from '@jgb/core/tool-guides-i18n'
import type { ToolId } from '@jgb/core/tools'
import { router, useLocalSearchParams } from 'expo-router'
import { Pressable, ScrollView, Text, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { ToolIcon } from '@/components/ToolIcon'
import { GuideSteps } from '@/components/ToolScreen'
import { Button } from '@/components/ui'
import { useI18n } from '@/lib/i18n'
import { colors, font, space } from '@/theme'
import { useTools } from '@/tools'

/** "How to use it" for one tool, as a bottom sheet (opened from a tool's ⓘ button or Guides). */
export default function GuideSheet() {
  const { tool: id, from } = useLocalSearchParams<{ tool: ToolId; from?: string }>()
  const { t, locale } = useI18n()
  const insets = useSafeAreaInsets()
  const tools = useTools()
  const tool = tools.find((entry) => entry.id === id) ?? tools[0]
  return (
    <ScrollView
      style={{ backgroundColor: colors.surface }}
      contentContainerStyle={{ padding: space(5), paddingTop: space(7), paddingBottom: insets.bottom + space(6) }}
    >
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: space(3), marginBottom: space(5) }}>
        <ToolIcon tool={tool} size={44} />
        <View style={{ flex: 1 }}>
          <Text style={[font.label, { color: colors.textFaint, marginBottom: 0 }]}>{t('guides.howToLabel')}</Text>
          <Text accessibilityRole="header" style={[font.heading, { color: colors.text }]}>
            {tool.name}
          </Text>
        </View>
        <Pressable accessibilityRole="button" onPress={() => router.back()} hitSlop={12}>
          <Text style={{ color: colors.textMuted, fontWeight: '700' }}>{t('common.done')}</Text>
        </Pressable>
      </View>
      <GuideSteps guide={localizedGuide(tool.id, 'app', locale)} accent={tool.colors.accent} />
      {/* From the Guides page, offer to open the tool; from the tool's own ? button it's already open. */}
      {from === 'guides' && (
        <Button
          title={t('guides.openTool', { name: tool.name })}
          icon="arrow-right"
          gradient={tool.colors.gradient}
          style={{ marginTop: space(6) }}
          onPress={() => {
            router.back()
            router.push(tool.path)
          }}
        />
      )}
    </ScrollView>
  )
}
