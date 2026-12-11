import { ScrollView } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { LanguageList } from '@/components/LanguageList'
import { useI18n } from '@/lib/i18n'
import { colors, space } from '@/theme'

/** Settings → Language: the four languages; a tap switches the whole app at once and is remembered. */
export default function Language() {
  const insets = useSafeAreaInsets()
  const { locale, choose } = useI18n()
  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: colors.bg }}
      contentContainerStyle={{ padding: space(4), paddingBottom: insets.bottom + space(8) }}
    >
      <LanguageList selected={locale} onSelect={choose} />
    </ScrollView>
  )
}
