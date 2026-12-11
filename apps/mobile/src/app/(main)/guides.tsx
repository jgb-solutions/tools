import { router } from 'expo-router'
import { ScrollView, Text } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { Group, Row } from '@/components/List'
import { ToolIcon } from '@/components/ToolIcon'
import { useT } from '@/lib/i18n'
import { colors, font, space } from '@/theme'
import { CATEGORIES, useTools } from '@/tools'

/** Guides: pick a tool to open its step-by-step guide as a sheet. */
export default function Guides() {
  const t = useT()
  const insets = useSafeAreaInsets()
  const tools = useTools()
  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: colors.bg }}
      contentContainerStyle={{ padding: space(4), paddingBottom: insets.bottom + space(8) }}
    >
      <Text style={[font.small, { color: colors.textMuted, marginBottom: space(6), marginHorizontal: space(1) }]}>{t('guides.intro')}</Text>
      {CATEGORIES.map((c) => (
        <Group key={c.id} title={t(`categories.${c.id}`)}>
          {tools
            .filter((tool) => tool.category === c.id)
            .map((tool) => (
              <Row
                key={tool.id}
                leading={<ToolIcon tool={tool} size={32} />}
                title={t('common.howToUse', { name: tool.name })}
                onPress={() => router.push({ pathname: '/guide/[tool]', params: { tool: tool.id, from: 'guides' } })}
              />
            ))}
        </Group>
      ))}
    </ScrollView>
  )
}
