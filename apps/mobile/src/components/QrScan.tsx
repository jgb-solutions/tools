import { readQr, type QrContent } from '@jgb/core/qr-read'
import { CameraView, scanFromURLAsync, useCameraPermissions, type BarcodeScanningResult } from 'expo-camera'
import * as Clipboard from 'expo-clipboard'
import * as ImagePicker from 'expo-image-picker'
import { useFocusEffect } from 'expo-router'
import { useCallback, useRef, useState } from 'react'
import { Linking, Pressable, StyleSheet, Text, View } from 'react-native'
import { Icon } from '@/components/Icon'
import { Button, Card, EmptyState, Label, Notice, tap } from '@/components/ui'
import { track } from '@/lib/api'
import { useT } from '@/lib/i18n'
import { openWeb } from '@/lib/links'
import { alpha, colors, font, radius, space } from '@/theme'
import { toolById } from '@/tools'

/**
 * The QR tool's Scan tab: read a code with the camera or from a photo, then show what it holds.
 * Nothing opens on its own: a link is shown in full, with warnings, and opens only when tapped.
 * The camera permission is asked only when "Use camera" is tapped; photos come through the system
 * photo picker, which needs no permission. Frames and photos are read on the phone, never sent.
 */
export function QrScan() {
  const t = useT()
  const tool = toolById('qr')
  const [permission, requestPermission] = useCameraPermissions()
  const [cameraOn, setCameraOn] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [result, setResult] = useState<{ raw: string; content: QrContent } | null>(null)
  // The scanner reports the same code many times a second: keep only the first.
  const handled = useRef(false)

  // The camera stops when the screen loses focus (only one preview can run at a time).
  useFocusEffect(useCallback(() => () => setCameraOn(false), []))

  const show = (raw: string) => {
    const content = readQr(raw)
    setResult({ raw, content })
    setError(null)
    track('qr', 'scan', content.kind)
  }

  const startCamera = async () => {
    setError(null)
    setResult(null)
    let granted = permission?.granted ?? false
    if (!granted) {
      if (permission && !permission.canAskAgain) {
        setError('blocked')
        return
      }
      granted = (await requestPermission()).granted
    }
    if (!granted) {
      setError(t('qrScan.cameraDenied'))
      return
    }
    handled.current = false
    setCameraOn(true)
  }

  const onScanned = ({ data }: BarcodeScanningResult) => {
    if (handled.current || !data) return
    handled.current = true
    tap()
    setCameraOn(false)
    show(data)
  }

  const scanPhoto = async () => {
    setCameraOn(false)
    setError(null)
    setResult(null)
    const res = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], quality: 1 })
    const uri = res.canceled ? null : res.assets[0]?.uri
    if (!uri) return
    setBusy(true)
    try {
      const [found] = await scanFromURLAsync(uri, ['qr'])
      if (found?.data) show(found.data)
      else setError(t('qrScan.noCodeInPhoto'))
    } catch {
      setError(t('qrScan.photoUnreadable'))
    } finally {
      setBusy(false)
    }
  }

  return (
    <View style={{ gap: space(4) }}>
      <Card>
        {cameraOn ? (
          <View style={styles.camera}>
            <CameraView
              style={StyleSheet.absoluteFill}
              facing="back"
              barcodeScannerSettings={{ barcodeTypes: ['qr'] }}
              onBarcodeScanned={onScanned}
              accessibilityLabel={t('qrScan.cameraView')}
            />
            <View pointerEvents="none" style={styles.frame} />
            <Text style={styles.cameraHint}>{t('qrScan.pointCamera')}</Text>
          </View>
        ) : (
          !result && <EmptyState icon="qrcode" text={t('qrScan.empty')} />
        )}

        <View style={{ gap: space(2), marginTop: space(4) }}>
          {cameraOn ? (
            <Button title={t('qrScan.stopCamera')} icon="stop" variant="secondary" onPress={() => setCameraOn(false)} />
          ) : (
            <Button
              title={result ? t('qrScan.scanAnother') : t('qrScan.useCamera')}
              icon="camera"
              onPress={() => void startCamera()}
              gradient={tool.colors.gradient}
            />
          )}
          <Button title={t('qrScan.scanPhoto')} icon="image" variant="secondary" loading={busy} onPress={() => void scanPhoto()} />
        </View>

        {error === 'blocked' ? (
          <View style={{ marginTop: space(4) }}>
            <Notice tone="warn" icon="camera" title={t('qrScan.cameraOffTitle')}>
              <Text style={[font.small, { color: colors.textMuted }]}>{t('qrScan.cameraOffText')}</Text>
              <Pressable accessibilityRole="button" onPress={() => void Linking.openSettings()} hitSlop={8}>
                <Text style={[font.small, { color: tool.colors.accent, fontWeight: '800', marginTop: space(2) }]}>
                  {t('qrScan.openSettings')}
                </Text>
              </Pressable>
            </Notice>
          </View>
        ) : (
          error && (
            <View style={{ marginTop: space(4) }}>
              <Notice tone="bad" icon="circle-xmark">
                {error}
              </Notice>
            </View>
          )
        )}

        <View style={styles.privacy}>
          <Icon name="lock" size={12} color={tool.colors.accent} />
          <Text style={[font.tiny, { color: colors.textFaint }]}>{t('qrScan.privacy')}</Text>
        </View>
      </Card>

      {result && <ScanResult raw={result.raw} content={result.content} />}
    </View>
  )
}

function CopyButton({ text, title, primary = false }: { text: string; title: string; primary?: boolean }) {
  const t = useT()
  const [done, setDone] = useState(false)
  return (
    <Button
      title={done ? t('qrScan.copied') : title}
      icon={done ? 'check' : 'copy'}
      variant={primary ? 'primary' : 'secondary'}
      gradient={toolById('qr').colors.gradient}
      onPress={async () => {
        await Clipboard.setStringAsync(text)
        setDone(true)
        setTimeout(() => setDone(false), 1500)
      }}
    />
  )
}

function Row({ label, value, mono = false }: { label: string; value: string | null; mono?: boolean }) {
  if (!value) return null
  return (
    <View style={styles.row}>
      <Text style={[font.tiny, { color: colors.textFaint }]}>{label}</Text>
      <Text selectable style={[mono ? font.mono : font.body, { color: colors.text }]}>
        {value}
      </Text>
    </View>
  )
}

function Warning({ children }: { children: string }) {
  return (
    <Notice tone="warn" icon="triangle-exclamation">
      {children}
    </Notice>
  )
}

const telUrl = (n: string) => `tel:${n.replace(/[^\d+]/g, '')}`

function mailtoUrl(to: string, subject: string | null, body: string | null): string {
  const query = [subject && `subject=${encodeURIComponent(subject)}`, body && `body=${encodeURIComponent(body)}`].filter(Boolean).join('&')
  return `mailto:${encodeURIComponent(to)}${query ? `?${query}` : ''}`
}

function ScanResult({ raw, content }: { raw: string; content: QrContent }) {
  const t = useT()
  const tool = toolById('qr')
  const [showPassword, setShowPassword] = useState(false)
  const [showRaw, setShowRaw] = useState(false)
  const open = (url: string) => void Linking.openURL(url).catch(() => undefined)
  return (
    <Card>
      <View style={[styles.badge, { backgroundColor: alpha(tool.colors.accent, 0.15) }]}>
        <Text style={[styles.badgeText, { color: tool.colors.accent }]}>{t(`qrScan.kinds.${content.kind}`)}</Text>
      </View>

      <View style={{ gap: space(3) }}>
        {content.kind === 'url' && (
          <>
            <Text selectable style={[font.mono, { color: colors.text }]}>
              {content.url}
            </Text>
            <Text style={[font.small, { color: colors.textMuted }]}>
              {/* The host in bold, wherever the language puts it in the sentence. */}
              {t('qrScan.goesTo', { host: '\u0001' })
                .split('\u0001')
                .flatMap((part, i) => [
                  ...(i > 0
                    ? [
                        <Text key={`h${i}`} style={{ color: colors.text, fontWeight: '700' }}>
                          {content.host}
                        </Text>,
                      ]
                    : []),
                  part,
                ])}
            </Text>
            {content.warnings.map((w) => (
              <Warning key={w}>{t(`qrScan.warnings.${w}`)}</Warning>
            ))}
            <Button
              title={t('qrScan.openLink')}
              icon="arrow-up-right-from-square"
              gradient={tool.colors.gradient}
              onPress={() => void openWeb(content.url)}
            />
            <CopyButton text={content.url} title={t('qrScan.copyLink')} />
          </>
        )}

        {content.kind === 'wifi' && (
          <>
            <View>
              <Row label={t('qrScan.networkName')} value={content.ssid} />
              <Row
                label={t('qrScan.security')}
                value={
                  content.security === 'nopass'
                    ? t('qrScan.securityOpen')
                    : content.security === 'WEP'
                      ? t('qrScan.securityWep')
                      : t('qrScan.securityWpa')
                }
              />
              {content.hidden && <Row label={t('qrScan.hiddenNetwork')} value={t('qrScan.hiddenYes')} />}
              {content.password && (
                <View style={[styles.row, { flexDirection: 'row', alignItems: 'center', gap: space(2) }]}>
                  <View style={{ flex: 1 }}>
                    <Text style={[font.tiny, { color: colors.textFaint }]}>{t('qrScan.password')}</Text>
                    <Text selectable style={[font.mono, { color: colors.text }]}>
                      {showPassword ? content.password : '•'.repeat(Math.min(content.password.length, 16))}
                    </Text>
                  </View>
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={showPassword ? t('qrScan.hidePassword') : t('qrScan.showPassword')}
                    onPress={() => setShowPassword((s) => !s)}
                    hitSlop={10}
                  >
                    <Icon name={showPassword ? 'eye-slash' : 'eye'} size={18} color={colors.textSoft} />
                  </Pressable>
                </View>
              )}
            </View>
            {content.password && <CopyButton text={content.password} title={t('qrScan.copyPassword')} primary />}
            <CopyButton text={content.ssid} title={t('qrScan.copyNetworkName')} />
            <Text style={[font.small, { color: colors.textFaint }]}>{t('qrScan.joinWifi')}</Text>
          </>
        )}

        {content.kind === 'email' && (
          <>
            <View>
              <Row label={t('qrScan.to')} value={content.to} mono />
              <Row label={t('qrScan.subject')} value={content.subject} />
              <Row label={t('qrScan.message')} value={content.body} />
            </View>
            <Button
              title={t('qrScan.writeEmail')}
              icon="envelope"
              gradient={tool.colors.gradient}
              onPress={() => open(mailtoUrl(content.to, content.subject, content.body))}
            />
            <CopyButton text={content.to} title={t('qrScan.copyAddress')} />
          </>
        )}

        {content.kind === 'phone' && (
          <>
            <Text selectable style={[font.mono, { color: colors.text, fontSize: 20 }]}>
              {content.number}
            </Text>
            <Button title={t('qrScan.call')} icon="phone" gradient={tool.colors.gradient} onPress={() => open(telUrl(content.number))} />
            <CopyButton text={content.number} title={t('qrScan.copyNumber')} />
          </>
        )}

        {content.kind === 'sms' && (
          <>
            <View>
              <Row label={t('qrScan.to')} value={content.number} mono />
              <Row label={t('qrScan.message')} value={content.body} />
            </View>
            <Button
              title={t('qrScan.sendText')}
              icon="message"
              gradient={tool.colors.gradient}
              onPress={() =>
                open(`sms:${content.number.replace(/[^\d+]/g, '')}${content.body ? `?body=${encodeURIComponent(content.body)}` : ''}`)
              }
            />
            <CopyButton text={content.body ?? content.number} title={content.body ? t('qrScan.copyMessage') : t('qrScan.copyNumber')} />
          </>
        )}

        {content.kind === 'contact' && (
          <>
            <View>
              <Row label={t('qrScan.name')} value={content.name} />
              <Row label={t('qrScan.company')} value={content.org} />
              <Row label={t('qrScan.phone')} value={content.phones.join('\n') || null} mono />
              <Row label={t('qrScan.email')} value={content.emails.join('\n') || null} mono />
              <Row label={t('qrScan.website')} value={content.urls.join('\n') || null} mono />
            </View>
            <CopyButton
              text={[content.name, content.org, ...content.phones, ...content.emails, ...content.urls].filter(Boolean).join('\n')}
              title={t('qrScan.copyDetails')}
              primary
            />
          </>
        )}

        {content.kind === 'geo' && (
          <>
            <View>
              <Row label={t('qrScan.place')} value={content.query} />
              <Row label={t('qrScan.coordinates')} value={`${content.lat}, ${content.lon}`} mono />
            </View>
            <Button
              title={t('qrScan.openMap')}
              icon="map-location-dot"
              gradient={tool.colors.gradient}
              onPress={() =>
                void openWeb(`https://www.openstreetmap.org/?mlat=${content.lat}&mlon=${content.lon}#map=16/${content.lat}/${content.lon}`)
              }
            />
            <CopyButton text={`${content.lat}, ${content.lon}`} title={t('qrScan.copyCoordinates')} />
          </>
        )}

        {content.kind === 'text' && (
          <>
            {content.scheme && <Warning>{t('qrScan.schemeWarning', { scheme: content.scheme })}</Warning>}
            <Text selectable style={[font.mono, { color: colors.text }]}>
              {content.text}
            </Text>
            <CopyButton text={content.text} title={t('qrScan.copyText')} primary />
          </>
        )}

        {content.kind !== 'text' && (
          <View>
            <Pressable accessibilityRole="button" onPress={() => setShowRaw((s) => !s)} hitSlop={8}>
              <Label>{showRaw ? t('qrScan.hideRaw') : t('qrScan.showRaw')}</Label>
            </Pressable>
            {showRaw && (
              <Text selectable style={[font.mono, { color: colors.textSoft, fontSize: 12 }]}>
                {raw}
              </Text>
            )}
          </View>
        )}
      </View>
    </Card>
  )
}

const styles = StyleSheet.create({
  camera: { aspectRatio: 1, borderRadius: radius.lg, overflow: 'hidden', backgroundColor: '#000' },
  frame: {
    position: 'absolute',
    top: '18%',
    left: '18%',
    right: '18%',
    bottom: '18%',
    borderRadius: radius.lg,
    borderWidth: 2,
    borderColor: 'rgba(196,181,253,0.85)',
  },
  cameraHint: {
    position: 'absolute',
    bottom: space(3),
    left: 0,
    right: 0,
    textAlign: 'center',
    color: '#fff',
    fontWeight: '700',
    textShadowColor: 'rgba(0,0,0,0.6)',
    textShadowRadius: 6,
  },
  privacy: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, marginTop: space(4) },
  row: { gap: 2, paddingVertical: space(2), borderBottomWidth: 1, borderBottomColor: 'rgba(255,255,255,0.05)' },
  badge: { alignSelf: 'flex-start', paddingHorizontal: space(3), paddingVertical: 4, borderRadius: 999, marginBottom: space(3) },
  badgeText: { fontSize: 11, fontWeight: '800', letterSpacing: 1, textTransform: 'uppercase' },
})
