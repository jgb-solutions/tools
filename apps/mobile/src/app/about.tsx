import { BRAND_COLORS } from '@jgb/core/brand'
import { Pressable, ScrollView, Text, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { Group, Row, RowIcon } from '@/components/List'
import { Logo } from '@/components/Logo'
import { useI18n } from '@/lib/i18n'
import { emailSupport, openSitePage, openWeb, PARENT_SITE, SUPPORT_EMAIL, WEBSITE } from '@/lib/links'
import { colors, font, space } from '@/theme'

/** About, opened from Settings: the app, support, the terms, the website and the company behind it. */
export default function About() {
  const insets = useSafeAreaInsets()
  const { t } = useI18n()
  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: colors.bg }}
      contentContainerStyle={{ padding: space(4), paddingBottom: insets.bottom + space(8) }}
    >
      <View style={{ alignItems: 'center', gap: space(3), marginTop: space(4), marginBottom: space(8) }}>
        {/* One mark per screen; the version is shown once, at the bottom of Settings. */}
        <Logo height={36} />
        <Text style={[font.small, { color: colors.textMuted, textAlign: 'center', maxWidth: 320 }]}>{t('about.tagline')}</Text>
      </View>

      <Group title={t('about.support')}>
        <Row
          leading={<RowIcon name="envelope" color="#0ea5e9" />}
          title={t('about.contact')}
          subtitle={SUPPORT_EMAIL}
          onPress={() => emailSupport()}
        />
        <Row
          leading={<RowIcon name="bug" color="#ef4444" />}
          title={t('about.reportProblem')}
          onPress={() => emailSupport('Bug report (app)')}
        />
        <Row
          leading={<RowIcon name="lightbulb" color="#eab308" />}
          title={t('about.suggestTool')}
          onPress={() => emailSupport('Tool idea (app)')}
        />
      </Group>

      <Group title={t('about.legal')}>
        <Row
          leading={<RowIcon name="file-lines" color="#64748b" />}
          title={t('about.terms')}
          accessibilityRole="link"
          onPress={() => openSitePage('/terms')}
        />
      </Group>

      <Group title={t('about.website')}>
        <Row
          leading={<RowIcon name="globe" color={BRAND_COLORS.orange} />}
          title="tools.jgb.solutions"
          subtitle={t('about.websiteSubtitle')}
          onPress={() => openWeb(WEBSITE)}
        />
      </Group>

      <Pressable
        accessibilityRole="link"
        accessibilityLabel={t('about.productOf')}
        onPress={() => openWeb(PARENT_SITE)}
        style={({ pressed }) => [{ alignItems: 'center', paddingVertical: space(2), marginTop: space(2) }, pressed && { opacity: 0.7 }]}
      >
        <Text style={[font.small, { color: colors.textFaint }]}>{t('about.productOf')}</Text>
      </Pressable>
    </ScrollView>
  )
}
