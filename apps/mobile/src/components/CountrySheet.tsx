import { COUNTRIES, searchCountries, type CountryOption } from '@jgb/core/countries'
import type { CountryCode } from 'libphonenumber-js'
import { useMemo, useState } from 'react'
import { FlatList, Modal, Pressable, StyleSheet, Text, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { useT } from '@/lib/i18n'
import { colors, font, radius, space } from '@/theme'
import { Icon } from './Icon'
import { Field } from './ui'

export const countryOption = (code: CountryCode) => COUNTRIES.find((c) => c.iso2 === code)

/** Full-screen sheet to pick a country by name, code or dial code. */
export function CountrySheet({
  visible,
  value,
  onSelect,
  onClose,
}: {
  visible: boolean
  value: CountryCode
  onSelect: (c: CountryCode) => void
  onClose: () => void
}) {
  const t = useT()
  const insets = useSafeAreaInsets()
  const [query, setQuery] = useState('')
  const results = useMemo(() => searchCountries(query), [query])

  const pick = (c: CountryOption) => {
    onSelect(c.iso2)
    setQuery('')
    onClose()
  }

  return (
    <Modal visible={visible} animationType="slide" presentationStyle="pageSheet" onRequestClose={onClose}>
      <View style={{ flex: 1, backgroundColor: colors.surface, paddingTop: space(5) }}>
        <View style={styles.head}>
          <Text style={[font.heading, { color: colors.text }]}>{t('countrySheet.title')}</Text>
          <Pressable accessibilityRole="button" accessibilityLabel={t('common.close')} hitSlop={12} onPress={onClose}>
            <Icon name="xmark" size={18} color={colors.textMuted} />
          </Pressable>
        </View>
        <View style={{ paddingHorizontal: space(5), marginBottom: space(3) }}>
          <Field
            icon="magnifying-glass"
            placeholder={t('countrySheet.searchPlaceholder')}
            value={query}
            onChangeText={setQuery}
            autoFocus
            accessibilityLabel={t('countrySheet.searchLabel')}
            autoCapitalize="none"
          />
        </View>
        <FlatList
          data={results}
          keyExtractor={(c) => c.iso2}
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={{ paddingBottom: insets.bottom + space(6) }}
          initialNumToRender={20}
          ListEmptyComponent={
            <Text style={[font.small, { color: colors.textFaint, textAlign: 'center', marginTop: space(8) }]}>
              {t('countrySheet.noMatch', { query })}
            </Text>
          }
          renderItem={({ item }) => {
            const active = item.iso2 === value
            return (
              <Pressable
                accessibilityRole="button"
                accessibilityState={{ selected: active }}
                onPress={() => pick(item)}
                style={({ pressed }) => [styles.row, (pressed || active) && { backgroundColor: 'rgba(255,255,255,0.06)' }]}
              >
                <Text style={{ fontSize: 24 }}>{item.flag}</Text>
                <Text style={[font.body, { color: colors.text, flex: 1 }]} numberOfLines={1}>
                  {item.label.replace(/\s*\(\+\d+\)$/, '')}
                </Text>
                <Text style={[font.small, { color: colors.textFaint, fontVariant: ['tabular-nums'] }]}>{item.dialCode}</Text>
                {active && <Icon name="check" size={14} color={colors.good} />}
              </Pressable>
            )
          }}
        />
      </View>
    </Modal>
  )
}

const styles = StyleSheet.create({
  head: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: space(5),
    marginBottom: space(4),
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space(4),
    paddingHorizontal: space(5),
    paddingVertical: space(3),
    borderRadius: radius.sm,
  },
})
