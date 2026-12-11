import { extractYouTubeId, THUMB_SIZES, thumbUrl, watchUrl, type ThumbSize } from '@jgb/core/youtube'
import * as z from 'zod'
import * as Clipboard from 'expo-clipboard'
import { Image } from 'expo-image'
import { useLocalSearchParams } from 'expo-router'
import { useEffect, useState } from 'react'
import { Linking, Pressable, StyleSheet, Text, View } from 'react-native'
import { Icon } from '@/components/Icon'
import { ToolScreen } from '@/components/ToolScreen'
import { Button, Card, EmptyState, Field, Label } from '@/components/ui'
import { track } from '@/lib/api'
import { useT } from '@/lib/i18n'
import { openWeb } from '@/lib/links'
import { downloadToCache, shareFile } from '@/lib/share'
import { useRecentList } from '@/lib/storage'
import { timeAgo } from '@/lib/time'
import { alpha, colors, font, radius, space } from '@/theme'
import { toolById } from '@/tools'

type VideoInfo = { title: string | null; channel: string | null }
const RecentSchema = z.object({ id: z.string(), title: z.string().nullable(), channel: z.string().nullable(), at: z.string() })
type Recent = z.infer<typeof RecentSchema>

/** The fields we use from YouTube's oEmbed answer (anything else, or a bad answer, is ignored). */
const OEmbedSchema = z.object({ title: z.string().optional(), author_name: z.string().optional() })
type SizeState = 'loading' | 'ok' | 'missing'

/** Title + channel from YouTube's public oEmbed endpoint. Null on any failure. */
async function fetchVideoInfo(id: string): Promise<VideoInfo> {
  try {
    const res = await fetch(`https://www.youtube.com/oembed?format=json&url=${encodeURIComponent(watchUrl(id))}`)
    if (!res.ok) return { title: null, channel: null }
    const json = OEmbedSchema.safeParse(await res.json())
    return json.success ? { title: json.data.title ?? null, channel: json.data.author_name ?? null } : { title: null, channel: null }
  } catch {
    return { title: null, channel: null }
  }
}

export default function YouTubeThumbnail() {
  const t = useT()
  const tool = toolById('youtube')
  const params = useLocalSearchParams<{ v?: string }>()
  const [input, setInput] = useState(params.v ?? '')
  // Title/channel and which sizes exist, remembered per video id.
  const [infos, setInfos] = useState<Record<string, VideoInfo>>({})
  const [sizeStates, setSizeStates] = useState<Record<string, SizeState>>({})
  const [busy, setBusy] = useState<string | null>(null)
  const [copied, setCopied] = useState<string | null>(null)
  const recent = useRecentList<Recent>('youtube.recent', RecentSchema, (r) => r.id, 12)

  const videoId = input.trim() ? extractYouTubeId(input.trim()) : null
  const inputError = input.trim() && !videoId ? t('youtube.invalidLink') : null
  const info = videoId ? (infos[videoId] ?? null) : null
  const sizes: Record<string, SizeState | undefined> = Object.fromEntries(
    THUMB_SIZES.map((s) => [s.key, videoId ? sizeStates[`${videoId}:${s.key}`] : undefined]),
  )
  const setSize = (key: string, state: SizeState) => videoId && setSizeStates((s) => ({ ...s, [`${videoId}:${key}`]: state }))

  // Look up as soon as a valid link is pasted: title and channel, then remember it on this phone.
  useEffect(() => {
    if (!videoId) return
    let cancelled = false
    track('youtube', 'lookup')
    fetchVideoInfo(videoId).then((i) => {
      if (cancelled) return
      setInfos((all) => ({ ...all, [videoId]: i }))
      recent.add({ id: videoId, title: i.title, channel: i.channel, at: new Date().toISOString() })
    })
    return () => {
      cancelled = true
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- once per video; `recent.add` is stable enough
  }, [videoId])

  const onLoad = (size: ThumbSize, width: number) => {
    // YouTube answers missing sizes with a 120×90 grey placeholder.
    setSize(size.key, size.key !== 'default' && width <= 120 ? 'missing' : 'ok')
  }

  const save = async (size: ThumbSize) => {
    if (!videoId) return
    setBusy(size.key)
    try {
      const file = await downloadToCache(thumbUrl(videoId, size.key), `youtube-${videoId}-${size.width}x${size.height}.jpg`)
      await shareFile(file.uri, { mimeType: 'image/jpeg', uti: 'public.jpeg', title: t('youtube.saveThumbnail') })
      track('youtube', 'download', size.key)
    } catch {
      // Share sheet dismissed or download failed.
    } finally {
      setBusy(null)
    }
  }

  const copyUrl = async (size: ThumbSize) => {
    if (!videoId) return
    await Clipboard.setStringAsync(thumbUrl(videoId, size.key))
    setCopied(size.key)
    setTimeout(() => setCopied(null), 1500)
  }

  const available = THUMB_SIZES.filter((s) => sizes[s.key] !== 'missing')
  const best = available.find((s) => sizes[s.key] === 'ok')

  return (
    <ToolScreen tool="youtube">
      <Card>
        <Field
          label={t('youtube.linkLabel')}
          accent={tool.colors.accent}
          icon="link"
          value={input}
          onChangeText={setInput}
          placeholder={t('youtube.linkPlaceholder')}
          autoCapitalize="none"
          keyboardType="url"
          error={inputError}
          hint={t('youtube.linkHint')}
          trailing={
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={t('common.paste')}
              hitSlop={8}
              style={{ paddingHorizontal: space(4) }}
              onPress={async () => setInput((await Clipboard.getStringAsync()).trim())}
            >
              <Text style={{ color: tool.colors.accent, fontWeight: '800' }}>{t('common.paste')}</Text>
            </Pressable>
          }
        />

        {videoId ? (
          <View style={{ marginTop: space(4) }}>
            <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: space(3), marginBottom: space(3) }}>
              <View style={{ flex: 1 }}>
                <Text style={[font.heading, { color: colors.text }]} numberOfLines={2}>
                  {info?.title ?? (info ? t('youtube.untitled') : t('youtube.loadingVideo'))}
                </Text>
                {info?.channel && <Text style={[font.small, { color: colors.textMuted }]}>{info.channel}</Text>}
              </View>
              <Pressable
                accessibilityRole="link"
                hitSlop={8}
                onPress={() => Linking.openURL(watchUrl(videoId))}
                style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}
              >
                <Text style={{ color: colors.textSoft, fontWeight: '700' }}>{t('youtube.watch')}</Text>
                <Icon name="arrow-up-right-from-square" size={11} color={colors.textSoft} />
              </Pressable>
            </View>
            <View style={styles.hero}>
              {best && (
                <Image
                  source={thumbUrl(videoId, best.key)}
                  style={StyleSheet.absoluteFill}
                  contentFit="cover"
                  transition={200}
                  accessibilityLabel={t('youtube.thumbnailAlt', { title: info?.title ?? videoId })}
                />
              )}
            </View>

            <View style={{ gap: space(3), marginTop: space(4) }}>
              {available.map((size) => {
                const ready = sizes[size.key] === 'ok'
                return (
                  <View key={size.key} style={[styles.size, !ready && { opacity: 0.6 }]}>
                    <Image
                      source={thumbUrl(videoId, size.key)}
                      style={styles.thumb}
                      contentFit="cover"
                      onLoad={(e) => onLoad(size, e.source.width)}
                      onError={() => setSize(size.key, 'missing')}
                    />
                    <View style={{ flex: 1 }}>
                      <Text style={{ color: colors.text, fontWeight: '700' }}>{t(`coreText.thumbSizes.${size.key}`)}</Text>
                      <Text style={[font.tiny, { color: colors.textFaint, fontVariant: ['tabular-nums'] }]}>
                        {size.width} × {size.height}
                      </Text>
                    </View>
                    <Pressable
                      accessibilityRole="button"
                      accessibilityLabel={t('youtube.copySizeLink', { size: t(`coreText.thumbSizes.${size.key}`) })}
                      disabled={!ready}
                      hitSlop={8}
                      onPress={() => copyUrl(size)}
                      style={styles.iconBtn}
                    >
                      <Icon name={copied === size.key ? 'check' : 'copy'} size={14} color={colors.textSoft} />
                    </Pressable>
                    <Pressable
                      accessibilityRole="link"
                      accessibilityLabel={t('youtube.openSizeImage', { size: t(`coreText.thumbSizes.${size.key}`) })}
                      disabled={!ready}
                      hitSlop={8}
                      onPress={() => openWeb(thumbUrl(videoId, size.key))}
                      style={styles.iconBtn}
                    >
                      <Icon name="arrow-up-right-from-square" size={14} color={colors.textSoft} />
                    </Pressable>
                    <Button
                      title={t('youtube.save')}
                      icon="download"
                      compact
                      onPress={() => save(size)}
                      disabled={!ready}
                      loading={busy === size.key}
                      gradient={tool.colors.gradient}
                      accessibilityLabel={t('youtube.saveSize', {
                        size: t(`coreText.thumbSizes.${size.key}`),
                        width: size.width,
                        height: size.height,
                      })}
                    />
                  </View>
                )
              })}
            </View>
            {sizes.maxresdefault === 'missing' && (
              <Text style={[font.tiny, { color: colors.textFaint, marginTop: space(3) }]}>{t('youtube.noFullHd')}</Text>
            )}
          </View>
        ) : (
          <View style={{ marginTop: space(4) }}>
            <EmptyState icon="image" text={t('youtube.empty')} />
          </View>
        )}
      </Card>

      {recent.items.length > 0 && (
        <View style={{ marginTop: space(6) }}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
            <Label>{t('youtube.recent')}</Label>
            <Pressable accessibilityRole="button" onPress={recent.clear} hitSlop={8}>
              <Text style={[font.small, { color: colors.textFaint, fontWeight: '700' }]}>{t('common.clear')}</Text>
            </Pressable>
          </View>
          <View style={styles.grid}>
            {recent.items.map((r) => (
              <Pressable
                key={r.id}
                accessibilityRole="button"
                accessibilityLabel={r.title ?? r.id}
                onPress={() => setInput(watchUrl(r.id))}
                style={[styles.recent, r.id === videoId && { borderColor: alpha('#ef4444', 0.6), backgroundColor: alpha('#ef4444', 0.1) }]}
              >
                <Image source={thumbUrl(r.id, 'mqdefault')} style={{ width: '100%', aspectRatio: 16 / 9 }} contentFit="cover" />
                <View style={{ padding: space(3) }}>
                  <Text numberOfLines={2} style={{ color: colors.text, fontWeight: '700', fontSize: 13 }}>
                    {r.title ?? r.id}
                  </Text>
                  <Text style={[font.tiny, { color: colors.textFaint, marginTop: 2 }]} numberOfLines={1}>
                    {r.channel ?? 'YouTube'} · {timeAgo(r.at, t)}
                  </Text>
                </View>
              </Pressable>
            ))}
          </View>
        </View>
      )}
    </ToolScreen>
  )
}

const styles = StyleSheet.create({
  hero: {
    width: '100%',
    aspectRatio: 16 / 9,
    borderRadius: radius.lg,
    overflow: 'hidden',
    backgroundColor: '#000',
    borderWidth: 1,
    borderColor: colors.border,
  },
  size: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space(3),
    padding: space(3),
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.overlay,
  },
  thumb: { width: 72, height: 44, borderRadius: 8, backgroundColor: '#000' },
  iconBtn: {
    width: 40,
    height: 40,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: colors.borderStrong,
  },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: space(3) },
  recent: {
    width: '48%',
    flexGrow: 1,
    borderRadius: radius.md,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: 'rgba(15,23,42,0.85)',
  },
})
