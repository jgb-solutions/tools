import { toE164 } from '@jgb/core/phone-e164'
import { buildQrPayload, QR_TYPES, type QrFields, type QrType } from '@jgb/core/qr-payloads'
import { addQrLogo, isHexColor, qrColorWarning } from '@jgb/core/qr-style'
import * as Clipboard from 'expo-clipboard'
import { ImageManipulator, SaveFormat } from 'expo-image-manipulator'
import * as ImagePicker from 'expo-image-picker'
import { useLocalSearchParams } from 'expo-router'
import QRCode from 'qrcode'
import { useEffect, useMemo, useRef, useState, type ComponentRef } from 'react'
import { Image, Pressable, StyleSheet, Text, View } from 'react-native'
import { SvgXml } from 'react-native-svg'
import { captureRef } from 'react-native-view-shot'
import { Icon } from '@/components/Icon'
import { QrScan } from '@/components/QrScan'
import { ToolScreen } from '@/components/ToolScreen'
import { Button, Card, Field, Label, Pill, Segmented, ToggleRow, tap } from '@/components/ui'
import { track } from '@/lib/api'
import { coreText } from '@/lib/core-text'
import { useT } from '@/lib/i18n'
import { shareFile, writeCacheFile } from '@/lib/share'
import { colors, font, radius, space } from '@/theme'
import { toolById } from '@/tools'

const TYPES = [
  { id: 'url', label: 'qr.types.url', icon: 'link' },
  { id: 'text', label: 'qr.types.text', icon: 'font' },
  { id: 'wifi', label: 'qr.types.wifi', icon: 'wifi' },
  { id: 'whatsapp', label: 'qr.types.whatsapp', icon: 'whatsapp' },
  { id: 'email', label: 'qr.types.email', icon: 'envelope' },
  { id: 'phone', label: 'qr.types.phone', icon: 'phone' },
  { id: 'contact', label: 'qr.types.contact', icon: 'address-card' },
] as const satisfies readonly { id: QrType; label: string; icon: string }[]

const LEVELS = [
  { id: 'L', label: 'qr.levels.low' },
  { id: 'M', label: 'qr.levels.medium' },
  { id: 'Q', label: 'qr.levels.high' },
  { id: 'H', label: 'qr.levels.max' },
] as const

/** `name` is the preset's id (kept in state); `label` is its translated name. */
const STYLES = [
  { fg: '#0f172a', bg: '#ffffff', name: 'Classic', label: 'qr.styles.classic' },
  { fg: '#4c1d95', bg: '#ffffff', name: 'Violet', label: 'qr.styles.violet' },
  { fg: '#065f46', bg: '#ecfdf5', name: 'Mint', label: 'qr.styles.mint' },
  { fg: '#9f1239', bg: '#fff1f2', name: 'Rose', label: 'qr.styles.rose' },
  { fg: '#ffffff', bg: '#0f172a', name: 'Night', label: 'qr.styles.night' },
] as const
type Colors = { fg: string; bg: string }

/** Quick picks for custom colors (any #rrggbb can be typed too). */
const CODE_COLORS = ['#0f172a', '#1d4ed8', '#4c1d95', '#065f46', '#9f1239', '#b45309']
const BACKGROUND_COLORS = ['#ffffff', '#f8fafc', '#fef3c7', '#ecfdf5', '#eff6ff', '#fdf2f8']

/** A picked logo, square-cropped and shrunk to 256 px, as a PNG data URL. Stays on the phone. */
async function pickLogo(): Promise<string | null> {
  const res = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], allowsEditing: true, aspect: [1, 1], quality: 1 })
  if (res.canceled || !res.assets[0]) return null
  const ctx = ImageManipulator.manipulate(res.assets[0].uri)
  ctx.resize({ width: 256, height: null })
  const image = await ctx.renderAsync()
  const saved = await image.saveAsync({ format: SaveFormat.PNG, base64: true })
  return saved.base64 ? `data:image/png;base64,${saved.base64}` : null
}

const SIZES = [256, 512, 1024] as const

export default function QrGenerator() {
  const t = useT()
  const tool = toolById('qr')
  const params = useLocalSearchParams<{ type?: string; phone?: string; msg?: string; url?: string; text?: string; mode?: string }>()
  const [mode, setMode] = useState<'create' | 'scan'>(params.mode === 'scan' ? 'scan' : 'create')
  const [type, setType] = useState<QrType>(QR_TYPES.includes(params.type as QrType) ? (params.type as QrType) : 'url')
  // Shared numbers are always international; a "+" can arrive as a space after URL decoding.
  const phoneParam = params.phone?.trim().replace(/^(\d)/, '+$1') ?? ''
  const [fields, setFields] = useState<QrFields>({
    url: params.url ?? '',
    text: params.text ?? '',
    phone: phoneParam,
    message: params.msg ?? '',
    security: 'WPA',
  })
  // A preset by name, or 'custom' with its own colors.
  const [styleName, setStyleName] = useState<string>(STYLES[0].name)
  const [custom, setCustom] = useState<Colors>({ fg: STYLES[0].fg, bg: STYLES[0].bg })
  const [draft, setDraft] = useState<Colors>(custom)
  const [logo, setLogo] = useState<string | null>(null)
  const [logoError, setLogoError] = useState<string | null>(null)
  const [level, setLevel] = useState<(typeof LEVELS)[number]['id']>('M')
  const [size, setSize] = useState<(typeof SIZES)[number]>(512)
  const [svg, setSvg] = useState<string | null>(null)
  const [busy, setBusy] = useState<string | null>(null)
  const [copied, setCopied] = useState(false)
  const previewRef = useRef<ComponentRef<typeof View>>(null)

  const set = (key: keyof QrFields) => (value: string | boolean) => setFields((f) => ({ ...f, [key]: value }))
  const payload = useMemo(() => buildQrPayload(type, fields, toE164), [type, fields])
  const style: Colors = styleName === 'custom' ? custom : (STYLES.find((s) => s.name === styleName) ?? STYLES[0])
  const colorWarning = qrColorWarning(style.fg, style.bg)
  // A logo covers part of the code, so the highest error correction is used with one.
  const effectiveLevel = logo ? 'H' : level
  /** The code as SVG (at `width` when given), with the logo when there is one. */
  const renderSvg = async (value: string, width?: number) => {
    const out = await QRCode.toString(value, {
      type: 'svg',
      errorCorrectionLevel: effectiveLevel,
      margin: 2,
      color: { dark: style.fg, light: style.bg },
      ...(width ? { width } : {}),
    })
    return logo ? addQrLogo(out, logo, style.bg) : out
  }
  /** Custom color typed or picked: applied once it's a full #rrggbb. */
  const setCustomColor = (key: keyof Colors, value: string) => {
    const next = { ...draft, [key]: value }
    setDraft(next)
    if (isHexColor(value)) setCustom((c) => ({ ...c, [key]: value.toLowerCase() }))
  }
  const addLogo = async () => {
    setLogoError(null)
    try {
      const picked = await pickLogo()
      if (picked) setLogo(picked)
    } catch {
      setLogoError(t('qr.logoError'))
    }
  }

  // Drawn on the device whenever the content or style changes.
  useEffect(() => {
    if (!payload.ok) return
    let cancelled = false
    QRCode.toString(payload.value, {
      type: 'svg',
      errorCorrectionLevel: effectiveLevel,
      margin: 2,
      color: { dark: style.fg, light: style.bg },
    })
      .then((out) => !cancelled && setSvg(logo ? addQrLogo(out, logo, style.bg) : out))
      .catch(() => !cancelled && setSvg(null))
    return () => {
      cancelled = true
    }
  }, [payload, effectiveLevel, style.fg, style.bg, logo])

  const preview = payload.ok ? svg : null

  const sharePng = async () => {
    if (!preview || !previewRef.current) return
    setBusy('png')
    try {
      const uri = await captureRef(previewRef, { format: 'png', width: size, height: size, fileName: `qr-${type}` })
      await shareFile(uri, { mimeType: 'image/png', uti: 'public.png', title: t('qr.shareTitle') })
      track('qr', 'download', type)
    } catch {
      // Share sheet dismissed.
    } finally {
      setBusy(null)
    }
  }

  const shareSvg = async () => {
    if (!payload.ok) return
    setBusy('svg')
    try {
      const out = await renderSvg(payload.value, size)
      const file = await writeCacheFile(`qr-${type}.svg`, new TextEncoder().encode(out))
      await shareFile(file.uri, { mimeType: 'image/svg+xml', uti: 'public.svg-image', title: t('qr.shareTitleSvg') })
      track('qr', 'download', type)
    } catch {
      // Share sheet dismissed.
    } finally {
      setBusy(null)
    }
  }

  const copyImage = async () => {
    if (!preview || !previewRef.current) return
    const base64 = await captureRef(previewRef, { format: 'png', width: size, height: size, result: 'base64' })
    await Clipboard.setImageAsync(base64)
    setCopied(true)
    setTimeout(() => setCopied(false), 1500)
    track('qr', 'copy', type)
  }

  const accent = tool.colors.accent

  return (
    <ToolScreen tool="qr">
      <View style={{ marginBottom: space(4) }}>
        <Segmented
          options={[
            { value: 'create', label: t('qr.modeCreate') },
            { value: 'scan', label: t('qr.modeScan') },
          ]}
          value={mode}
          onChange={setMode}
        />
      </View>
      {mode === 'scan' ? (
        <QrScan />
      ) : (
        <>
          <Card>
            <Label color={accent}>{t('qr.contentQuestion')}</Label>
            <View style={styles.types}>
              {TYPES.map((entry) => {
                const active = entry.id === type
                return (
                  <Pressable
                    key={entry.id}
                    accessibilityRole="tab"
                    accessibilityState={{ selected: active }}
                    onPress={() => {
                      tap()
                      setType(entry.id)
                    }}
                    style={[styles.type, active && styles.typeActive]}
                  >
                    <Icon name={entry.icon} size={16} color={active ? '#020617' : colors.textMuted} />
                    <Text style={[styles.typeText, active && { color: '#020617' }]}>{t(entry.label)}</Text>
                  </Pressable>
                )
              })}
            </View>

            <View style={{ gap: space(4), marginTop: space(4) }}>
              {type === 'url' && (
                <Field
                  label={t('qr.types.url')}
                  accent={accent}
                  value={fields.url}
                  onChangeText={set('url')}
                  placeholder="example.com/menu"
                  autoCapitalize="none"
                  keyboardType="url"
                />
              )}
              {type === 'text' && (
                <Field
                  label={t('qr.types.text')}
                  accent={accent}
                  value={fields.text}
                  onChangeText={set('text')}
                  placeholder={t('qr.textPlaceholder')}
                  multiline
                  style={{ minHeight: 90, textAlignVertical: 'top' }}
                />
              )}
              {type === 'wifi' && (
                <>
                  <Field
                    label={t('qr.networkName')}
                    accent={accent}
                    value={fields.ssid}
                    onChangeText={set('ssid')}
                    placeholder={t('qr.networkPlaceholder')}
                    autoCapitalize="none"
                  />
                  <View>
                    <Label color={accent}>{t('qr.security')}</Label>
                    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space(2) }}>
                      {(['WPA', 'WEP', 'nopass'] as const).map((s) => (
                        <Pill
                          key={s}
                          label={s === 'WPA' ? t('qr.securityWpa') : s === 'WEP' ? t('qr.securityWep') : t('qr.securityNone')}
                          active={fields.security === s}
                          onPress={() => set('security')(s)}
                        />
                      ))}
                    </View>
                  </View>
                  {fields.security !== 'nopass' && (
                    <Field
                      label={t('qr.password')}
                      accent={accent}
                      value={fields.password}
                      onChangeText={set('password')}
                      autoCapitalize="none"
                      secureTextEntry={false}
                    />
                  )}
                  <ToggleRow
                    label={t('qr.hiddenNetwork')}
                    value={Boolean(fields.hidden)}
                    onChange={set('hidden')}
                    color={tool.colors.gradient[0]}
                  />
                </>
              )}
              {type === 'whatsapp' && (
                <>
                  <Field
                    label={t('common.phoneNumber')}
                    accent={accent}
                    value={fields.phone}
                    onChangeText={set('phone')}
                    placeholder="+509 3456 7890"
                    keyboardType="phone-pad"
                    hint={t('qr.phoneHint')}
                  />
                  <Field
                    label={t('common.messageOptional')}
                    accent={accent}
                    value={fields.message}
                    onChangeText={set('message')}
                    placeholder={t('qr.whatsappPlaceholder')}
                    multiline
                  />
                </>
              )}
              {type === 'email' && (
                <>
                  <Field
                    label={t('qr.emailAddress')}
                    accent={accent}
                    value={fields.email}
                    onChangeText={set('email')}
                    placeholder="hello@example.com"
                    keyboardType="email-address"
                    autoCapitalize="none"
                  />
                  <Field label={t('qr.subjectOptional')} accent={accent} value={fields.subject} onChangeText={set('subject')} />
                  <Field label={t('common.messageOptional')} accent={accent} value={fields.body} onChangeText={set('body')} multiline />
                </>
              )}
              {type === 'phone' && (
                <Field
                  label={t('common.phoneNumber')}
                  accent={accent}
                  value={fields.phone}
                  onChangeText={set('phone')}
                  placeholder="+509 3456 7890"
                  keyboardType="phone-pad"
                  hint={t('qr.phoneHint')}
                />
              )}
              {type === 'contact' && (
                <>
                  <Field
                    label={t('qr.fullName')}
                    accent={accent}
                    value={fields.name}
                    onChangeText={set('name')}
                    placeholder="Jean Pierre"
                  />
                  <Field
                    label={t('qr.phoneOptional')}
                    accent={accent}
                    value={fields.phone}
                    onChangeText={set('phone')}
                    placeholder="+509 3456 7890"
                    keyboardType="phone-pad"
                  />
                  <Field
                    label={t('qr.emailOptional')}
                    accent={accent}
                    value={fields.email}
                    onChangeText={set('email')}
                    keyboardType="email-address"
                    autoCapitalize="none"
                  />
                  <Field label={t('qr.companyOptional')} accent={accent} value={fields.org} onChangeText={set('org')} />
                  <Field
                    label={t('qr.websiteOptional')}
                    accent={accent}
                    value={fields.website}
                    onChangeText={set('website')}
                    keyboardType="url"
                    autoCapitalize="none"
                  />
                </>
              )}
            </View>
          </Card>

          <Card style={{ marginTop: space(4), alignItems: 'center' }}>
            {/* Rounded frame on screen; the square inside is what gets saved. */}
            <View style={styles.preview} accessibilityRole="image" accessibilityLabel={t('qr.previewLabel')}>
              <View ref={previewRef} collapsable={false} style={{ flex: 1, backgroundColor: style.bg }}>
                {preview ? (
                  <SvgXml xml={preview} width="100%" height="100%" />
                ) : (
                  <View style={styles.placeholder}>
                    <Icon name="qrcode" size={44} color="#cbd5e1" />
                    <Text style={[font.small, { color: '#64748b', textAlign: 'center' }]}>
                      {payload.ok ? t('qr.generating') : coreText(payload.error, t)}
                    </Text>
                  </View>
                )}
              </View>
            </View>

            <View style={{ alignSelf: 'stretch', gap: space(4), marginTop: space(4) }}>
              <View>
                <Label color={accent}>{t('qr.style')}</Label>
                <View style={{ flexDirection: 'row', gap: space(2) }}>
                  {STYLES.map((s) => (
                    <Pressable
                      key={s.name}
                      accessibilityRole="button"
                      accessibilityLabel={t('qr.styleColors', { name: t(s.label) })}
                      accessibilityState={{ selected: s.name === styleName }}
                      onPress={() => {
                        tap()
                        setStyleName(s.name)
                      }}
                      style={[styles.swatch, { backgroundColor: s.bg }, s.name === styleName && styles.swatchActive]}
                    >
                      <View style={{ width: 16, height: 16, borderRadius: 4, backgroundColor: s.fg }} />
                    </Pressable>
                  ))}
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={t('qr.customColors')}
                    accessibilityState={{ selected: styleName === 'custom' }}
                    onPress={() => {
                      tap()
                      setStyleName('custom')
                    }}
                    style={[styles.swatch, { backgroundColor: colors.overlay }, styleName === 'custom' && styles.swatchActive]}
                  >
                    <Icon name="palette" size={18} color={colors.text} />
                  </Pressable>
                </View>
                {styleName === 'custom' && (
                  <View style={{ gap: space(3), marginTop: space(3) }}>
                    {(['fg', 'bg'] as const).map((key) => (
                      <View key={key}>
                        <Field
                          label={key === 'fg' ? t('qr.codeColor') : t('qr.background')}
                          accent={accent}
                          value={draft[key]}
                          onChangeText={(v) => setCustomColor(key, v.trim())}
                          autoCapitalize="none"
                          autoCorrect={false}
                          maxLength={7}
                          error={isHexColor(draft[key]) ? undefined : t('qr.colorError')}
                          trailing={<View style={[styles.colorDot, { backgroundColor: custom[key] }]} />}
                        />
                        <View style={{ flexDirection: 'row', gap: space(2), marginTop: space(2) }}>
                          {(key === 'fg' ? CODE_COLORS : BACKGROUND_COLORS).map((c) => (
                            <Pressable
                              key={c}
                              accessibilityRole="button"
                              accessibilityLabel={
                                key === 'fg' ? t('qr.codeColorChip', { color: c }) : t('qr.backgroundColorChip', { color: c })
                              }
                              onPress={() => setCustomColor(key, c)}
                              style={[styles.colorChip, { backgroundColor: c }, custom[key] === c && styles.swatchActive]}
                            />
                          ))}
                        </View>
                      </View>
                    ))}
                  </View>
                )}
                {colorWarning && <Text style={[font.tiny, { color: colors.warn, marginTop: space(2) }]}>{coreText(colorWarning, t)}</Text>}
              </View>
              <View>
                <Label color={accent}>{t('qr.logoSection')}</Label>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: space(3) }}>
                  {logo && <Image source={{ uri: logo }} style={styles.logoThumb} accessibilityLabel={t('qr.yourLogo')} />}
                  <Button
                    title={logo ? t('qr.change') : t('qr.addLogo')}
                    icon="image"
                    onPress={addLogo}
                    variant="secondary"
                    style={{ flex: 1 }}
                  />
                  {logo && (
                    <Button
                      title={t('common.remove')}
                      icon="xmark"
                      onPress={() => setLogo(null)}
                      variant="secondary"
                      accessibilityLabel={t('qr.removeLogo')}
                    />
                  )}
                </View>
                <Text style={[font.tiny, { color: colors.textFaint, marginTop: space(2) }]}>{logoError ?? t('qr.logoHint')}</Text>
              </View>
              <View>
                <Label color={accent}>{t('qr.errorCorrection')}</Label>
                <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space(2) }}>
                  {LEVELS.map((l) => (
                    <Pill key={l.id} label={t(l.label)} active={effectiveLevel === l.id} onPress={() => !logo && setLevel(l.id)} />
                  ))}
                </View>
              </View>
              <View>
                <Label color={accent}>{t('qr.imageSize')}</Label>
                <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space(2) }}>
                  {SIZES.map((s) => (
                    <Pill key={s} label={t('qr.sizePx', { size: s })} active={size === s} onPress={() => setSize(s)} />
                  ))}
                </View>
              </View>
              <View style={{ flexDirection: 'row', gap: space(2) }}>
                <Button
                  title={t('qr.sharePng')}
                  icon="arrow-up-from-bracket"
                  onPress={sharePng}
                  disabled={!preview}
                  loading={busy === 'png'}
                  gradient={tool.colors.gradient}
                  style={{ flex: 1 }}
                />
                <Button
                  title={t('qr.svg')}
                  icon="download"
                  onPress={shareSvg}
                  disabled={!preview}
                  loading={busy === 'svg'}
                  variant="secondary"
                  accessibilityLabel={t('qr.shareSvg')}
                />
              </View>
              <Button
                title={copied ? t('common.copied') : t('qr.copyImage')}
                icon={copied ? 'check' : 'copy'}
                onPress={copyImage}
                disabled={!preview}
                variant="secondary"
              />
            </View>
          </Card>
        </>
      )}
    </ToolScreen>
  )
}

const styles = StyleSheet.create({
  types: { flexDirection: 'row', flexWrap: 'wrap', gap: space(2) },
  type: {
    flexGrow: 1,
    flexBasis: '22%',
    alignItems: 'center',
    gap: 6,
    paddingVertical: space(3),
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.overlay,
  },
  typeActive: { backgroundColor: '#fff', borderColor: '#fff' },
  typeText: { color: colors.textMuted, fontWeight: '700', fontSize: 12 },
  preview: { width: 260, height: 260, borderRadius: radius.lg, overflow: 'hidden' },
  placeholder: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: space(3), padding: space(6), backgroundColor: '#f8fafc' },
  swatchActive: { borderColor: '#fff', borderWidth: 3 },
  colorDot: { width: 22, height: 22, borderRadius: 6, marginRight: space(3), borderWidth: 1, borderColor: colors.borderStrong },
  colorChip: { width: 34, height: 34, borderRadius: 10, borderWidth: 1, borderColor: colors.borderStrong },
  logoThumb: { width: 46, height: 46, borderRadius: 10, backgroundColor: '#fff' },
  // Six to a row, whatever the screen width.
  swatch: {
    flex: 1,
    maxWidth: 52,
    aspectRatio: 1,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: colors.borderStrong,
  },
})
