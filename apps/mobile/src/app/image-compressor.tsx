import {
  fitWithin,
  formatBytes,
  MAX_DIMENSIONS,
  MAX_FILES,
  outputFormatFor,
  outputName,
  percentChange,
  uniqueNames,
  type OutputChoice,
  type OutputFormat,
} from '@jgb/core/image-compress'
import { File } from 'expo-file-system'
import { Image } from 'expo-image'
import * as ImagePicker from 'expo-image-picker'
import { ImageManipulator, SaveFormat } from 'expo-image-manipulator'
import { zipSync } from 'fflate'
import { useEffect, useRef, useState } from 'react'
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native'
import { Icon } from '@/components/Icon'
import { ToolScreen } from '@/components/ToolScreen'
import { Button, Card, Label, Notice, Pill, Stepper } from '@/components/ui'
import { track } from '@/lib/api'
import { useT } from '@/lib/i18n'
import { shareFile, writeCacheFile } from '@/lib/share'
import { colors, font, radius, space } from '@/theme'
import { toolById } from '@/tools'

type Settings = { format: OutputChoice; quality: number; maxDimension: number }
type Source = { id: string; uri: string; name: string; type: string; size: number; width: number; height: number }
type Item = Source & {
  status: 'working' | 'done' | 'error'
  out?: { uri: string; name: string; size: number; width: number; height: number; format: OutputFormat }
}

const FORMATS = [
  { value: 'keep', label: 'image.keepFormat' },
  { value: 'webp', label: 'WebP' },
  { value: 'jpeg', label: 'JPEG' },
  { value: 'png', label: 'PNG' },
] as const satisfies readonly { value: OutputChoice; label: string }[]
const SAVE: Record<OutputFormat, SaveFormat> = { jpeg: SaveFormat.JPEG, png: SaveFormat.PNG, webp: SaveFormat.WEBP }
const MIME: Record<OutputFormat, string> = { jpeg: 'image/jpeg', png: 'image/png', webp: 'image/webp' }

let nextId = 0

/** Re-encode one image on the device: optional resize, then save in the chosen format. Metadata isn't copied. */
async function compress(src: Source, s: Settings): Promise<NonNullable<Item['out']>> {
  const format = outputFormatFor(s.format, src.type)
  const target = fitWithin(src.width, src.height, s.maxDimension)
  const ctx = ImageManipulator.manipulate(src.uri)
  if (target.width !== src.width) ctx.resize({ width: target.width, height: null })
  const image = await ctx.renderAsync()
  const saved = await image.saveAsync({ format: SAVE[format], compress: format === 'png' ? 1 : s.quality / 100 })
  const size = new File(saved.uri).size ?? 0
  return { uri: saved.uri, name: outputName(src.name, format), size, width: saved.width, height: saved.height, format }
}

export default function ImageCompressor() {
  const t = useT()
  const tool = toolById('image')
  const [settings, setSettings] = useState<Settings>({ format: 'keep', quality: 75, maxDimension: 2560 })
  const [items, setItems] = useState<Item[]>([])
  const [notice, setNotice] = useState<string | null>(null)
  const [zipping, setZipping] = useState(false)
  const generation = useRef(0)
  const itemsRef = useRef(items)
  useEffect(() => {
    itemsRef.current = items
  }, [items])

  const run = async (targets: Source[], s: Settings) => {
    const gen = generation.current
    for (const src of targets) {
      let update: Partial<Item>
      try {
        update = { status: 'done', out: await compress(src, s) }
      } catch {
        update = { status: 'error', out: undefined }
      }
      if (gen !== generation.current) return
      setItems((list) => list.map((i) => (i.id === src.id ? { ...i, ...update } : i)))
    }
  }

  // Redo everything when a setting changes.
  const first = useRef(true)
  useEffect(() => {
    if (first.current) {
      first.current = false
      return
    }
    const t = setTimeout(() => {
      generation.current++
      const reset = itemsRef.current.map((i) => ({ ...i, status: 'working' as const }))
      setItems(reset)
      void run(reset, settings)
    }, 250)
    return () => clearTimeout(t)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [settings.format, settings.quality, settings.maxDimension])

  const pick = async () => {
    const room = MAX_FILES - items.length
    if (room <= 0) {
      setNotice(t('image.limitReached', { max: MAX_FILES }))
      return
    }
    const res = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsMultipleSelection: true,
      selectionLimit: room,
      orderedSelection: true,
      // The original file (e.g. HEIC), so "before" sizes are real.
      preferredAssetRepresentationMode: ImagePicker.UIImagePickerPreferredAssetRepresentationMode.Current,
      quality: 1,
    })
    if (res.canceled) return
    setNotice(null)
    const fresh: Item[] = res.assets.map((a) => ({
      id: String(nextId++),
      uri: a.uri,
      name: a.fileName ?? `image-${nextId}.${(a.mimeType ?? 'image/jpeg').split('/')[1]}`,
      type: a.mimeType ?? 'image/jpeg',
      size: a.fileSize ?? new File(a.uri).size ?? 0,
      width: a.width,
      height: a.height,
      status: 'working',
    }))
    setItems((list) => [...list, ...fresh])
    void run(fresh, settings)
    track('image', 'compress', outputFormatFor(settings.format, fresh[0].type))
  }

  const done = items.filter((i): i is Item & { out: NonNullable<Item['out']> } => i.status === 'done' && Boolean(i.out))
  const before = done.reduce((n, i) => n + i.size, 0)
  const after = done.reduce((n, i) => n + i.out.size, 0)
  const working = items.some((i) => i.status === 'working')

  const shareOne = (i: (typeof done)[number]) => shareFile(i.out.uri, { mimeType: MIME[i.out.format], title: i.out.name }).catch(() => {})

  const shareZip = async () => {
    setZipping(true)
    try {
      const names = uniqueNames(done.map((i) => i.out.name))
      const entries = await Promise.all(done.map(async (i, n) => [names[n], await new File(i.out.uri).bytes()] as const))
      const zip = await writeCacheFile('compressed-images.zip', zipSync(Object.fromEntries(entries), { level: 0 }))
      track('image', 'download_zip')
      await shareFile(zip.uri, { mimeType: 'application/zip', uti: 'public.zip-archive', title: t('image.shareZipTitle') })
    } catch {
      // Share sheet dismissed.
    } finally {
      setZipping(false)
    }
  }

  const clear = () => {
    generation.current++
    setItems([])
    setNotice(null)
  }

  const accent = tool.colors.accent
  return (
    <ToolScreen tool="image">
      <Card>
        <Label color={accent}>{t('image.outputFormat')}</Label>
        <View style={styles.row}>
          {FORMATS.map((f) => (
            <Pill
              key={f.value}
              label={f.value === 'keep' ? t(f.label) : f.label}
              active={settings.format === f.value}
              onPress={() => setSettings((s) => ({ ...s, format: f.value }))}
            />
          ))}
        </View>
        <View style={{ marginTop: space(4), gap: space(2) }}>
          {settings.format === 'png' ? (
            <View style={styles.lossless}>
              <Text style={[font.small, { color: colors.textSoft, fontWeight: '600' }]}>{t('image.quality')}</Text>
              <Text style={[font.small, { color: colors.textFaint }]}>{t('image.lossless')}</Text>
            </View>
          ) : (
            <Stepper
              label={t('image.quality')}
              value={settings.quality}
              min={10}
              max={100}
              step={5}
              format={(v) => `${v}%`}
              onChange={(quality) => setSettings((s) => ({ ...s, quality }))}
            />
          )}
        </View>
        <View style={{ marginTop: space(4) }}>
          <Label color={accent}>{t('image.maxSize')}</Label>
          <View style={styles.row}>
            {MAX_DIMENSIONS.map((d) => (
              <Pill
                key={d}
                label={d ? `${d}px` : t('image.original')}
                active={settings.maxDimension === d}
                onPress={() => setSettings((s) => ({ ...s, maxDimension: d }))}
              />
            ))}
          </View>
        </View>

        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t('image.chooseImages')}
          onPress={pick}
          style={({ pressed }) => [styles.drop, pressed && { borderColor: '#f472b6', backgroundColor: 'rgba(236,72,153,0.1)' }]}
        >
          <Icon name="images" size={34} color="#f9a8d4" />
          <Text style={{ color: colors.text, fontWeight: '800', fontSize: 18 }}>{t('image.choosePhotos')}</Text>
          <Text style={[font.small, { color: colors.textMuted }]}>{t('image.pickerHint', { max: MAX_FILES })}</Text>
        </Pressable>
        {notice && <Notice tone="warn">{notice}</Notice>}

        {items.length > 0 && (
          <View style={{ marginTop: space(4) }}>
            <View style={styles.summary}>
              <Text style={[font.small, { color: colors.textSoft, flex: 1 }]} accessibilityLiveRegion="polite">
                {done.length > 0 ? (
                  <>
                    <Text style={styles.strong}>{formatBytes(before)}</Text> → <Text style={styles.strong}>{formatBytes(after)}</Text>{' '}
                    <Text style={{ color: after <= before ? colors.good : colors.warn, fontWeight: '800' }}>
                      ({percentChange(before, after)})
                    </Text>
                  </>
                ) : (
                  t('image.compressing')
                )}
              </Text>
              <Pressable accessibilityRole="button" onPress={clear} hitSlop={8}>
                <Text style={[font.small, { color: colors.textFaint, fontWeight: '700' }]}>{t('common.clear')}</Text>
              </Pressable>
            </View>
            {done.length > 1 && (
              <Button
                title={t('image.shareAll')}
                icon="file-zipper"
                onPress={shareZip}
                loading={zipping}
                disabled={working}
                gradient={tool.colors.gradient}
                style={{ marginBottom: space(3) }}
              />
            )}
            <View style={{ gap: space(2) }}>
              {items.map((item) => (
                <View key={item.id} style={styles.item}>
                  <Image source={item.out?.uri ?? item.uri} style={styles.thumb} contentFit="cover" />
                  <View style={{ flex: 1 }}>
                    <Text style={{ color: colors.text, fontWeight: '700' }} numberOfLines={1}>
                      {item.out?.name ?? item.name}
                    </Text>
                    <Text style={[font.tiny, { color: colors.textMuted, fontVariant: ['tabular-nums'] }]}>
                      {item.status === 'working' && t('image.compressing')}
                      {item.status === 'error' && <Text style={{ color: colors.bad }}>{t('image.unreadable')}</Text>}
                      {item.status === 'done' && item.out && (
                        <>
                          {formatBytes(item.size)} → {formatBytes(item.out.size)}{' '}
                          <Text style={{ color: item.out.size <= item.size ? colors.good : colors.warn, fontWeight: '800' }}>
                            {percentChange(item.size, item.out.size)}
                          </Text>{' '}
                          · {item.out.width}×{item.out.height}
                        </>
                      )}
                    </Text>
                  </View>
                  {item.status === 'working' && <ActivityIndicator color={accent} />}
                  {item.status === 'done' && item.out && (
                    <Pressable
                      accessibilityRole="button"
                      accessibilityLabel={t('image.share', { name: item.out.name })}
                      onPress={() => shareOne(item as (typeof done)[number])}
                      style={styles.share}
                    >
                      <Icon name="arrow-up-from-bracket" size={14} color="#fff" />
                    </Pressable>
                  )}
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={t('image.remove', { name: item.name })}
                    hitSlop={10}
                    onPress={() => setItems((l) => l.filter((i) => i.id !== item.id))}
                  >
                    <Icon name="xmark" size={14} color={colors.textFaint} />
                  </Pressable>
                </View>
              ))}
            </View>
            {done.some((i) => i.out.size > i.size) && (
              <Text style={[font.tiny, { color: colors.textFaint, marginTop: space(3) }]}>{t('image.gotBigger')}</Text>
            )}
          </View>
        )}

        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, marginTop: space(4) }}>
          <Icon name="lock" size={12} color="#f472b6" />
          <Text style={[font.tiny, { color: colors.textMuted, fontWeight: '600' }]}>{t('image.privacy')}</Text>
        </View>
      </Card>
    </ToolScreen>
  )
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: space(2) },
  lossless: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: space(4),
    minHeight: 54,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.overlay,
  },
  drop: {
    alignItems: 'center',
    gap: space(2),
    marginTop: space(4),
    marginBottom: space(2),
    paddingVertical: space(8),
    borderRadius: radius.xl,
    borderWidth: 2,
    borderStyle: 'dashed',
    borderColor: colors.borderStrong,
    backgroundColor: 'rgba(0,0,0,0.3)',
  },
  summary: { flexDirection: 'row', alignItems: 'center', marginBottom: space(3) },
  strong: { color: colors.text, fontWeight: '800' },
  item: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space(3),
    padding: space(3),
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.overlay,
  },
  thumb: { width: 52, height: 52, borderRadius: 12, backgroundColor: '#000' },
  share: { width: 38, height: 38, borderRadius: 12, alignItems: 'center', justifyContent: 'center', backgroundColor: '#db2777' },
})
