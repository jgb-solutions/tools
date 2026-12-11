import type { SiteLocale } from '@jgb/core/site-locales'
import { useState } from 'react'
import { ScrollView, Text, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { LanguageList } from '@/components/LanguageList'
import { Logo } from '@/components/Logo'
import { Button } from '@/components/ui'
import { translatorFor } from '@/lib/i18n-core'
import { useI18n } from '@/lib/i18n'
import { colors, font, space } from '@/theme'

/**
 * First launch only: pick a language, preselected with the phone's (or English). The screen speaks
 * the language being picked, so people see what they'll get before they confirm. Shown by the root
 * layout's guard until a choice is stored.
 */
export default function Welcome() {
  const insets = useSafeAreaInsets()
  const { detected, choose } = useI18n()
  const [selected, setSelected] = useState<SiteLocale>(detected)
  const t = translatorFor(selected)
  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: colors.bg }}
      contentContainerStyle={{ padding: space(4), paddingTop: insets.top + space(10), paddingBottom: insets.bottom + space(6) }}
    >
      <View style={{ alignItems: 'center', gap: space(3), marginBottom: space(8) }}>
        <Logo height={28} />
        <Text accessibilityRole="header" style={[font.title, { color: colors.text, textAlign: 'center', marginTop: space(4) }]}>
          {t('language.welcomeTitle')}
        </Text>
        <Text style={[font.small, { color: colors.textMuted, textAlign: 'center', maxWidth: 320 }]}>{t('language.welcomeText')}</Text>
      </View>
      <LanguageList selected={selected} detected={detected} onSelect={setSelected} labelsIn={selected} />
      <Button title={t('language.continue')} onPress={() => choose(selected)} style={{ marginTop: space(2) }} />
    </ScrollView>
  )
}
