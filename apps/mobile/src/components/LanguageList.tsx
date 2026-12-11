import { LOCALE_NAMES } from '@jgb-solutions/kit/i18n'
import { BRAND_COLORS } from '@jgb/core/brand'
import { SITE_LOCALES, type SiteLocale } from '@jgb/core/site-locales'
import { Icon } from '@/components/Icon'
import { Group, Row } from '@/components/List'
import { useI18n } from '@/lib/i18n'
import { translatorFor } from '@/lib/i18n-core'

/**
 * The three languages, each in its own name (English, Français, Español), with its
 * name in the current language below it; the selected one is checked. Used on the first-launch
 * screen and in Settings → Language.
 */
export function LanguageList({
  selected,
  detected,
  onSelect,
  labelsIn,
}: {
  selected: SiteLocale
  /** The phone's language: marked so people see why it was preselected. */
  detected?: SiteLocale
  onSelect: (locale: SiteLocale) => void
  /** Label the list in this language instead of the app's (the first-launch screen previews the choice). */
  labelsIn?: SiteLocale
}) {
  const app = useI18n()
  const t = labelsIn ? translatorFor(labelsIn) : app.t
  return (
    <Group footer={detected ? t('language.detectedNote', { language: LOCALE_NAMES[detected] }) : undefined}>
      {SITE_LOCALES.map((locale) => (
        <Row
          key={locale}
          accessibilityRole="radio"
          selected={locale === selected}
          title={LOCALE_NAMES[locale]}
          subtitle={t(`language.names.${locale}`)}
          chevron={false}
          onPress={() => onSelect(locale)}
          trailing={locale === selected ? <Icon name="check" size={16} color={BRAND_COLORS.orange} /> : undefined}
        />
      ))}
    </Group>
  )
}
