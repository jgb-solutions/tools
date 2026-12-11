import type { MyIp } from '@jgb/core/api'
import { COUNTRIES } from '@jgb/core/countries'
import { countryFlag } from '@jgb/core/geo-format'
import * as Clipboard from 'expo-clipboard'
import * as Device from 'expo-device'
import { getCalendars, getLocales } from 'expo-localization'
import { useCallback, useEffect, useState } from 'react'
import { ActivityIndicator, Dimensions, PixelRatio, Platform, Text, View } from 'react-native'
import { Icon } from '@/components/Icon'
import { ToolScreen } from '@/components/ToolScreen'
import { Button, Card, Notice } from '@/components/ui'
import { errorMessage, rpc, track } from '@/lib/api'
import { useT } from '@/lib/i18n'
import { colors, font, space } from '@/theme'
import { toolById } from '@/tools'

const countryName = (code: string) => COUNTRIES.find((c) => c.iso2 === code)?.label.replace(/\s*\(\+\d+\)$/, '') ?? code

function Row({ label, value, hint }: { label: string; value: string; hint?: string }) {
  return (
    <View
      style={{
        flexDirection: 'row',
        justifyContent: 'space-between',
        gap: space(4),
        paddingVertical: space(3),
        borderBottomWidth: 1,
        borderBottomColor: 'rgba(255,255,255,0.05)',
      }}
    >
      <Text style={[font.small, { color: colors.textMuted }]}>{label}</Text>
      <View style={{ flexShrink: 1, alignItems: 'flex-end' }}>
        <Text style={[font.small, { color: colors.text, fontWeight: '700', textAlign: 'right' }]}>{value}</Text>
        {hint && <Text style={[font.tiny, { color: colors.warn, textAlign: 'right' }]}>{hint}</Text>}
      </View>
    </View>
  )
}

function Section({ icon, title, accent, children }: { icon: string; title: string; accent: string; children: React.ReactNode }) {
  return (
    <Card style={{ marginTop: space(4) }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: space(2), marginBottom: space(1) }}>
        <Icon name={icon} size={14} color={accent} />
        <Text style={[font.label, { color: colors.textSoft }]}>{title}</Text>
      </View>
      {children}
    </Card>
  )
}

export default function MyIpScreen() {
  const t = useT()
  const tool = toolById('ip')
  const [info, setInfo] = useState<MyIp | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)
  const [copied, setCopied] = useState(false)

  const load = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      setInfo(await rpc.myIp.get())
    } catch (e) {
      setError(errorMessage(e, t))
    } finally {
      setLoading(false)
    }
  }, [t])

  // First load: `loading` starts true, so only update state once the answer arrives.
  useEffect(() => {
    track('ip', 'lookup')
    rpc.myIp
      .get()
      .then(setInfo)
      .catch((e: unknown) => setError(errorMessage(e, t)))
      .finally(() => setLoading(false))
    // eslint-disable-next-line react-hooks/exhaustive-deps -- once on open
  }, [])

  const copy = async () => {
    if (!info?.ip) return
    await Clipboard.setStringAsync(info.ip)
    setCopied(true)
    setTimeout(() => setCopied(false), 1500)
    track('ip', 'copy')
  }

  const deviceZone = getCalendars()[0]?.timeZone ?? null
  const { width, height } = Dimensions.get('screen')
  const scale = PixelRatio.get()
  const zoneMismatch = info?.timezone && deviceZone && info.timezone !== deviceZone
  const place = [info?.city, info?.region && info?.country ? info.region : null].filter(Boolean).join(', ')

  return (
    <ToolScreen tool="ip">
      <Card style={{ alignItems: 'center' }}>
        <Text style={[font.label, { color: tool.colors.accent }]}>
          {info?.version ? t('myIp.titleWithVersion', { version: info.version }) : t('myIp.title')}
        </Text>
        <View style={{ minHeight: 70, justifyContent: 'center', marginVertical: space(2) }}>
          {loading ? (
            <ActivityIndicator color={tool.colors.accent} size="large" />
          ) : (
            <Text
              selectable
              accessibilityLabel={t('myIp.ipAddress')}
              adjustsFontSizeToFit
              numberOfLines={1}
              style={[font.mono, { color: colors.text, fontSize: 38, fontWeight: '800', textAlign: 'center' }]}
            >
              {info?.ip ?? t('myIp.unavailable')}
            </Text>
          )}
        </View>
        {error && <Notice tone="bad">{error}</Notice>}
        {info?.local && <Text style={[font.small, { color: colors.warn, textAlign: 'center' }]}>{t('myIp.localNote')}</Text>}
        <View style={{ flexDirection: 'row', gap: space(2), marginTop: space(4), alignSelf: 'stretch' }}>
          <Button
            title={copied ? t('common.copied') : t('myIp.copyIp')}
            icon={copied ? 'check' : 'copy'}
            onPress={copy}
            disabled={!info?.ip}
            gradient={tool.colors.gradient}
            style={{ flex: 1 }}
          />
          <Button title={t('common.refresh')} icon="rotate-right" onPress={load} variant="secondary" disabled={loading} />
        </View>
      </Card>

      <Section icon="globe" title={t('myIp.approxLocation')} accent={tool.colors.accent}>
        <Row
          label={t('myIp.country')}
          value={info?.country ? `${countryFlag(info.country)} ${countryName(info.country)}` : t('common.unknown')}
        />
        <Row label={t('myIp.cityRegion')} value={place || t('common.unknown')} />
        <Row label={t('myIp.timeZone')} value={info?.timezone ?? t('common.unknown')} />
        <Text style={[font.tiny, { color: colors.textFaint, marginTop: space(3) }]}>{t('myIp.basedOnIp')}</Text>
      </Section>

      <Section icon="mobile-screen" title={t('myIp.yourDevice')} accent={tool.colors.accent}>
        <Row label={t('myIp.device')} value={Device.modelName ?? (Platform.OS === 'ios' ? 'iPhone' : t('myIp.androidPhone'))} />
        <Row label={t('myIp.system')} value={`${Device.osName ?? Platform.OS} ${Device.osVersion ?? ''}`.trim()} />
        <Row label={t('myIp.language')} value={getLocales()[0]?.languageTag ?? t('common.unknown')} />
        <Row
          label={t('myIp.deviceTimeZone')}
          value={deviceZone ?? t('common.unknown')}
          hint={zoneMismatch ? t('myIp.zoneMismatch') : undefined}
        />
        <Row label={t('myIp.screen')} value={`${Math.round(width * scale)} × ${Math.round(height * scale)}`} />
      </Section>

      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, marginTop: space(4) }}>
        <Icon name="lock" size={12} color={tool.colors.accent} />
        <Text style={[font.tiny, { color: colors.textMuted, fontWeight: '600' }]}>{t('myIp.privacy')}</Text>
      </View>
    </ToolScreen>
  )
}
