import { isSupportedCountry } from '@jgb/core/countries'
import * as z from 'zod'
import { buildMessengerUrls, SUPPORTS_MESSAGE, type MessengerId } from '@jgb/core/messenger-links'
import { normalizePhoneInput } from '@jgb/core/phone-input'
import AsyncStorage from '@react-native-async-storage/async-storage'
import * as Clipboard from 'expo-clipboard'
import { LinearGradient } from 'expo-linear-gradient'
import { getLocales } from 'expo-localization'
import { router } from 'expo-router'
import { AsYouType, getExampleNumber, parsePhoneNumberFromString, type CountryCode } from 'libphonenumber-js'
import mobileExamples from 'libphonenumber-js/mobile/examples'
import { useEffect, useMemo, useState } from 'react'
import { Alert, Linking, Pressable, StyleSheet, Text, View } from 'react-native'
import { countryOption, CountrySheet } from '@/components/CountrySheet'
import { Icon } from '@/components/Icon'
import { ToolScreen } from '@/components/ToolScreen'
import { Card, Field, Label, Notice, tap } from '@/components/ui'
import { track } from '@/lib/api'
import { useT } from '@/lib/i18n'
import { useRecentList } from '@/lib/storage'
import { alpha, colors, font, radius, space } from '@/theme'
import { toolById } from '@/tools'

const MESSENGERS: { id: MessengerId; name: string; icon: string; colors: [string, string] }[] = [
  { id: 'whatsapp', name: 'WhatsApp', icon: 'whatsapp', colors: ['#059669', '#15803d'] },
  { id: 'telegram', name: 'Telegram', icon: 'telegram', colors: ['#0284c7', '#1d4ed8'] },
  { id: 'signal', name: 'Signal', icon: 'signal-messenger', colors: ['#2563eb', '#4338ca'] },
  { id: 'sms', name: 'SMS', icon: 'comment-sms', colors: ['#475569', '#334155'] },
  { id: 'viber', name: 'Viber', icon: 'viber', colors: ['#7c3aed', '#6d28d9'] },
]
const messengerById = (id: MessengerId) => MESSENGERS.find((m) => m.id === id) ?? MESSENGERS[0]

const MessengerIdSchema = z.enum(['whatsapp', 'telegram', 'signal', 'sms', 'viber'] as const satisfies readonly MessengerId[])
const CountrySchema = z.custom<CountryCode>((v) => typeof v === 'string' && isSupportedCountry(v))
const RecentSchema = z.object({ e164: z.string(), country: CountrySchema, platform: MessengerIdSchema, at: z.number() })
type Recent = z.infer<typeof RecentSchema>
/** Saved choices; each field is optional and ignored when it doesn't check out. */
const PrefsSchema = z.object({
  country: CountrySchema.optional().catch(undefined),
  platform: MessengerIdSchema.optional().catch(undefined),
})
const PREFS_KEY = 'textAnyone.prefs'

export default function TextAnyone() {
  const t = useT()
  const tool = toolById('text')
  const [platform, setPlatform] = useState<MessengerId>('whatsapp')
  // Until the phone's region is known (or if it can't be): the US, like the website.
  const [country, setCountry] = useState<CountryCode>('US')
  const [phone, setPhone] = useState('')
  const [touched, setTouched] = useState(false)
  const [message, setMessage] = useState('')
  const [picking, setPicking] = useState(false)
  const [copied, setCopied] = useState(false)
  const recent = useRecentList<Recent>('textAnyone.recent', RecentSchema, (r) => r.e164, 6)

  // Restore the last country/app, or guess the country from the phone's region.
  useEffect(() => {
    AsyncStorage.getItem(PREFS_KEY)
      .then((raw) => {
        const saved = PrefsSchema.safeParse(raw ? JSON.parse(raw) : {})
        const prefs = saved.success ? saved.data : {}
        const region = getLocales()[0]?.regionCode ?? undefined
        const initial = prefs.country ?? (isSupportedCountry(region) ? region : undefined)
        if (initial) setCountry(initial)
        if (prefs.platform) setPlatform(prefs.platform)
      })
      .catch(() => {})
  }, [])

  const savePrefs = (next: { country?: CountryCode; platform?: MessengerId }) =>
    AsyncStorage.setItem(PREFS_KEY, JSON.stringify({ country, platform, ...next })).catch(() => {})

  const parsed = useMemo(() => (phone.trim() ? (parsePhoneNumberFromString(phone.trim(), country) ?? null) : null), [phone, country])
  const valid = Boolean(parsed?.isValid())
  const url = valid && parsed ? buildMessengerUrls(parsed.number, message)[platform] : null
  const placeholder = useMemo(() => getExampleNumber(country, mobileExamples)?.formatNational() ?? t('common.phoneNumber'), [country, t])
  const messenger = messengerById(platform)
  const option = countryOption(country)

  const onPhone = (raw: string) => {
    const value = normalizePhoneInput(raw)
    // A pasted international number ("+509 3456 7890") picks its own country.
    if (value.trim().startsWith('+')) {
      const intl = parsePhoneNumberFromString(value)
      if (isSupportedCountry(intl?.country) && intl.country !== country) {
        setCountry(intl.country)
        savePrefs({ country: intl.country })
        setPhone(intl.formatNational())
        return
      }
    }
    setPhone(new AsYouType(country).input(value))
  }

  const remember = (event: 'open_chat' | 'copy_link') => {
    if (!parsed?.isValid()) return
    track('text', event, platform)
    // Event handler, not render: the purity rule only trips here since the component reads the translator.
    // eslint-disable-next-line react-hooks/purity
    recent.add({ e164: parsed.number, country: parsed.country ?? country, platform, at: Date.now() })
  }

  const openChat = async () => {
    if (!url) return
    tap()
    remember('open_chat')
    try {
      await Linking.openURL(url)
    } catch {
      Alert.alert(t('text.notInstalledTitle', { app: messenger.name }), t('text.notInstalledText'))
    }
  }

  const copyLink = async () => {
    if (!url) return
    await Clipboard.setStringAsync(url)
    remember('copy_link')
    setCopied(true)
    setTimeout(() => setCopied(false), 1500)
  }

  return (
    <ToolScreen tool="text">
      <Card>
        <Label color={tool.colors.accent}>{t('text.app')}</Label>
        <View style={styles.platforms}>
          {MESSENGERS.map((m) => {
            const active = m.id === platform
            return (
              <Pressable
                key={m.id}
                accessibilityRole="button"
                accessibilityState={{ selected: active }}
                accessibilityLabel={m.name}
                onPress={() => {
                  tap()
                  setPlatform(m.id)
                  savePrefs({ platform: m.id })
                }}
                style={[styles.platform, active && { borderColor: alpha(m.colors[0], 0.8), backgroundColor: alpha(m.colors[0], 0.18) }]}
              >
                <Icon name={m.icon} size={20} color={active ? '#fff' : colors.textFaint} />
                <Text style={[styles.platformText, active && { color: '#fff' }]}>{m.name}</Text>
              </Pressable>
            )
          })}
        </View>

        <View style={{ marginTop: space(4), gap: space(4) }}>
          <View>
            <Label color={tool.colors.accent}>{t('text.country')}</Label>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={t('text.countryLabel', { name: option?.label ?? country })}
              onPress={() => setPicking(true)}
              style={styles.country}
            >
              <Text style={{ fontSize: 24 }}>{option?.flag}</Text>
              <Text style={[font.body, { color: colors.text, flex: 1 }]} numberOfLines={1}>
                {option?.label.replace(/\s*\(\+\d+\)$/, '') ?? country}
              </Text>
              <Text style={[font.small, { color: colors.textFaint }]}>{option?.dialCode}</Text>
              <Icon name="chevron-down" size={12} color={colors.textFaint} />
            </Pressable>
          </View>

          <Field
            label={t('common.phoneNumber')}
            accent={tool.colors.accent}
            value={phone}
            onChangeText={onPhone}
            onBlur={() => setTouched(true)}
            placeholder={placeholder}
            keyboardType="phone-pad"
            textContentType="telephoneNumber"
            autoComplete="tel"
            error={touched && phone.trim() && !valid ? t('text.invalidNumber') : null}
            hint={valid && parsed ? t('text.international', { number: parsed.formatInternational() }) : null}
            style={[font.mono, { fontSize: 20, letterSpacing: 0.5 }]}
          />

          <Field
            label={t('common.messageOptional')}
            accent={tool.colors.accent}
            value={message}
            onChangeText={setMessage}
            placeholder={t('text.messagePlaceholder')}
            multiline
            maxLength={1000}
            hint={message.trim() && !SUPPORTS_MESSAGE.has(platform) ? t('text.noPrefill', { app: messenger.name }) : null}
            style={{ minHeight: 70, textAlignVertical: 'top' }}
          />

          {platform === 'telegram' && <Notice tone="warn">{t('text.telegramNote')}</Notice>}

          <Pressable
            accessibilityRole="button"
            accessibilityState={{ disabled: !valid }}
            disabled={!valid}
            onPress={openChat}
            style={({ pressed }) => [{ opacity: valid ? (pressed ? 0.85 : 1) : 0.5 }]}
          >
            <LinearGradient
              colors={valid ? messenger.colors : ['#1e293b', '#1e293b']}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={styles.chat}
            >
              <Icon name={messenger.icon} size={22} color={valid ? '#fff' : colors.textFaint} />
              <Text style={[styles.chatText, !valid && { color: colors.textMuted }]}>
                {valid ? t('text.chatOn', { app: messenger.name }) : t('text.enterValid')}
              </Text>
            </LinearGradient>
          </Pressable>

          {valid && parsed && (
            <View style={styles.actions}>
              <Pressable accessibilityRole="button" onPress={copyLink} hitSlop={8}>
                <Text style={styles.action}>{copied ? t('text.linkCopied') : t('text.copyLink')}</Text>
              </Pressable>
              {platform === 'whatsapp' && (
                <Pressable
                  accessibilityRole="link"
                  hitSlop={8}
                  onPress={() =>
                    router.push({ pathname: '/qr', params: { type: 'whatsapp', phone: parsed.number, msg: message.trim() || undefined } })
                  }
                >
                  <Text style={styles.action}>{t('text.makeQr')}</Text>
                </Pressable>
              )}
            </View>
          )}
        </View>
      </Card>

      {recent.items.length > 0 && (
        <View style={{ marginTop: space(6) }}>
          <View style={styles.recentHead}>
            <Label>{t('text.recentNumbers')}</Label>
            <Pressable accessibilityRole="button" onPress={recent.clear} hitSlop={8}>
              <Text style={[font.small, { color: colors.textFaint, fontWeight: '700' }]}>{t('common.clear')}</Text>
            </Pressable>
          </View>
          <View style={{ gap: space(2) }}>
            {recent.items.map((r) => {
              const m = messengerById(r.platform)
              const pretty = parsePhoneNumberFromString(r.e164)?.formatInternational() ?? r.e164
              return (
                <View key={r.e164} style={styles.recent}>
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={t('text.use', { number: pretty })}
                    style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: space(3) }}
                    onPress={() => {
                      setCountry(r.country)
                      setPlatform(r.platform)
                      setTouched(true)
                      setPhone(parsePhoneNumberFromString(r.e164)?.formatNational() ?? r.e164)
                    }}
                  >
                    <Text style={{ fontSize: 20 }}>{countryOption(r.country)?.flag}</Text>
                    <Text style={[font.mono, { color: colors.text, fontSize: 16, flex: 1 }]}>{pretty}</Text>
                    <Icon name={m.icon} size={16} color={m.colors[0]} />
                  </Pressable>
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={t('text.remove', { number: pretty })}
                    hitSlop={10}
                    onPress={() => recent.remove(r.e164)}
                  >
                    <Icon name="xmark" size={14} color={colors.textFaint} />
                  </Pressable>
                </View>
              )
            })}
          </View>
          <Text style={[font.tiny, { color: colors.textFaint, marginTop: space(2), textAlign: 'center' }]}>{t('text.savedHere')}</Text>
        </View>
      )}

      <CountrySheet
        visible={picking}
        value={country}
        onClose={() => setPicking(false)}
        onSelect={(c) => {
          setCountry(c)
          savePrefs({ country: c })
          setPhone(new AsYouType(c).input(phone.replace(/\D/g, '')))
        }}
      />
    </ToolScreen>
  )
}

const styles = StyleSheet.create({
  platforms: { flexDirection: 'row', flexWrap: 'wrap', gap: space(2) },
  platform: {
    flexGrow: 1,
    flexBasis: '30%',
    alignItems: 'center',
    gap: 6,
    paddingVertical: space(3),
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.overlay,
  },
  platformText: { color: colors.textMuted, fontWeight: '700', fontSize: 13 },
  country: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space(3),
    minHeight: 54,
    paddingHorizontal: space(4),
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.input,
  },
  chat: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: space(3),
    paddingVertical: space(4),
    borderRadius: radius.lg,
    marginTop: space(1),
  },
  chatText: { color: '#fff', fontSize: 18, fontWeight: '800' },
  actions: { flexDirection: 'row', justifyContent: 'center', gap: space(4) },
  action: { color: colors.textMuted, fontWeight: '700', fontSize: 15 },
  recentHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' },
  recent: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space(3),
    padding: space(4),
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: 'rgba(15,23,42,0.85)',
  },
})
