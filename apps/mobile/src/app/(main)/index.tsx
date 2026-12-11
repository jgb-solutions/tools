import { matchesQuery } from '@jgb/core/tool-filter'
import { router } from 'expo-router'
import { Fragment, useMemo, useState } from 'react'
import { ScrollView, Text, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { AdBanner } from '@/components/AdBanner'
import { Group, Row } from '@/components/List'
import { ToolIcon } from '@/components/ToolIcon'
import { EmptyState, Field } from '@/components/ui'
import { useT } from '@/lib/i18n'
import { colors, font, space } from '@/theme'
import { CATEGORIES, TOOLS, useTools } from '@/tools'

/** Home: search, then every tool in native grouped lists by category. */
export default function Home() {
  const t = useT()
  const insets = useSafeAreaInsets()
  const [query, setQuery] = useState('')
  const tools = useTools()
  // Search matches the tool's name in the app's language, or its English text (QR, Wi-Fi, IP…).
  const found = useMemo(() => tools.filter((tool, i) => matchesQuery(tool, query) || matchesQuery(TOOLS[i], query)), [tools, query])
  const groups = CATEGORIES.map((c) => ({ ...c, tools: found.filter((tool) => tool.category === c.id) })).filter((g) => g.tools.length > 0)

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: colors.bg }}
      keyboardShouldPersistTaps="handled"
      keyboardDismissMode="on-drag"
      contentContainerStyle={{ paddingHorizontal: space(4), paddingTop: space(2), paddingBottom: insets.bottom + space(8) }}
    >
      <Text style={[font.tiny, { color: colors.textFaint, marginBottom: space(3), marginHorizontal: space(1) }]}>
        {t('home.summary', { count: tools.length })}
      </Text>
      <View style={{ marginBottom: space(5) }} accessibilityRole="search">
        <Field
          icon="magnifying-glass"
          placeholder={t('home.searchTools')}
          accessibilityLabel={t('home.searchTools')}
          value={query}
          onChangeText={setQuery}
          returnKeyType="search"
          clearButtonMode="while-editing"
          autoCapitalize="none"
        />
      </View>

      {groups.length === 0 ? (
        <EmptyState icon="magnifying-glass" text={t('home.noMatch', { query: query.trim() })} />
      ) : (
        groups.map((g, i) => (
          <Fragment key={g.id}>
            <Group title={t(`categories.${g.id}`)}>
              {g.tools.map((tool) => (
                <Row
                  key={tool.id}
                  accessibilityRole="link"
                  leading={<ToolIcon tool={tool} size={32} />}
                  title={tool.name}
                  subtitle={tool.description}
                  onPress={() => router.push(tool.path)}
                />
              ))}
            </Group>
            {/* Banners between groups: after the second, and at the end. */}
            {(i === 1 || i === groups.length - 1) && <AdBanner />}
          </Fragment>
        ))
      )}
    </ScrollView>
  )
}
