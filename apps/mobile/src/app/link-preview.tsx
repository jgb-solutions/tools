import { VerdictSchema, type LinkPreviewResult, type Verdict } from '@jgb/core/api'
import * as z from 'zod'
import { formatBytes } from '@jgb/core/image-compress'
import type { Issue } from '@jgb/core/link-meta'
import { useLocalSearchParams } from 'expo-router'
import { useEffect, useState } from 'react'
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native'
import { Icon } from '@/components/Icon'
import { PlatformPreviews } from '@/components/PlatformPreviews'
import { ToolScreen } from '@/components/ToolScreen'
import { Button, Card, EmptyState, Field, Label, Notice } from '@/components/ui'
import { rateLimitedFor } from '@jgb/core/rpc/errors'
import { errorMessage, rpc } from '@/lib/api'
import { coreText, waitIn } from '@/lib/core-text'
import { useI18n } from '@/lib/i18n'
import { useRecentList } from '@/lib/storage'
import { timeAgo } from '@/lib/time'
import { alpha, colors, font, radius, space } from '@/theme'
import { toolById } from '@/tools'

/** What the screen shows: a check result, or that this device hit the rate limit. */
type Shown = LinkPreviewResult | { status: 'limited'; retryAfterSec: number }

const RecentSchema = z.object({ url: z.string(), title: z.string().nullable(), verdict: VerdictSchema, at: z.string() })
type Recent = z.infer<typeof RecentSchema>

const VERDICT = {
  ok: { label: 'linkPreview.verdictOk', icon: 'circle-check', color: '#34d399' },
  warnings: { label: 'linkPreview.verdictWarnings', icon: 'triangle-exclamation', color: '#fbbf24' },
  error: { label: 'linkPreview.verdictError', icon: 'circle-xmark', color: '#fb7185' },
} as const satisfies Record<Verdict, { label: string; icon: string; color: string }>

const ISSUE = {
  error: { icon: 'circle-xmark', color: '#fb7185', label: 'linkPreview.issueError' },
  warn: { icon: 'triangle-exclamation', color: '#fbbf24', label: 'linkPreview.issueWarn' },
  info: { icon: 'circle-info', color: '#7dd3fc', label: 'linkPreview.issueInfo' },
} as const satisfies Record<Issue['level'], { icon: string; color: string; label: string }>

const host = (url: string) => {
  try {
    return new URL(url).host
  } catch {
    return url
  }
}

export default function LinkPreview() {
  const { t } = useI18n()
  const tool = toolById('link-preview')
  const params = useLocalSearchParams<{ url?: string }>()
  const [input, setInput] = useState(params.url ?? '')
  const [checking, setChecking] = useState(false)
  const [result, setResult] = useState<Shown | null>(null)
  const recent = useRecentList<Recent>('linkPreview.recent', RecentSchema, (r) => r.url, 10)

  const run = async (target = input) => {
    const url = target.trim()
    if (!url) return
    setInput(url)
    setChecking(true)
    setResult(null)
    try {
      const { result: r } = await rpc.linkPreview.check({ url })
      setResult(r)
      if (r.status === 'ok')
        recent.add({
          url: r.url,
          title: (r.meta.og.title ?? r.meta.title)?.slice(0, 200) ?? null,
          verdict: r.verdict,
          at: new Date().toISOString(),
        })
    } catch (e) {
      const wait = rateLimitedFor(e)
      setResult(wait !== null ? { status: 'limited', retryAfterSec: wait } : { status: 'error', url, error: errorMessage(e, t) })
    } finally {
      setChecking(false)
    }
  }

  // Opened from a shared link (jgbtools://link-preview?url=…): check right away, once, but only a
  // plain web address, so a link from another app can't send anything else to our server unasked.
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- one-time auto-run for shared links
    if (params.url && /^https?:\/\//i.test(params.url)) void run(params.url)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  return (
    <ToolScreen tool="link-preview">
      <Card>
        <Field
          label={t('linkPreview.pageLink')}
          accent={tool.colors.accent}
          icon="link"
          value={input}
          onChangeText={setInput}
          placeholder="https://your-site.com/page"
          autoCapitalize="none"
          keyboardType="url"
          returnKeyType="go"
          onSubmitEditing={() => run()}
        />
        <Button
          title={t('common.check')}
          icon="magnifying-glass"
          onPress={() => run()}
          loading={checking}
          disabled={!input.trim()}
          gradient={tool.colors.gradient}
          style={{ marginTop: space(4) }}
        />

        <View accessibilityLiveRegion="polite" style={{ marginTop: checking || !result || result.status !== 'ok' ? space(5) : 0 }}>
          {checking && (
            <View style={{ alignItems: 'center', gap: space(3), paddingVertical: space(8) }}>
              <ActivityIndicator size="large" color={tool.colors.accent} />
              <Text style={{ color: colors.text, fontWeight: '600', textAlign: 'center' }}>{t('linkPreview.fetching')}</Text>
            </View>
          )}
          {!checking && !result && <EmptyState icon="share-from-square" text={t('linkPreview.empty')} />}
          {!checking && result?.status === 'limited' && (
            <Notice tone="warn" icon="hourglass-half" title={t('linkPreview.slowDown')}>
              {t('linkPreview.limited', { wait: waitIn(result.retryAfterSec, t) })}
            </Notice>
          )}
          {!checking && result?.status === 'error' && (
            <Notice tone="bad" icon="circle-xmark" title={t('linkPreview.couldntRead')}>
              {coreText(result.error, t)}
            </Notice>
          )}
        </View>
      </Card>

      {!checking && result?.status === 'ok' && <Report result={result} />}

      {recent.items.length > 0 && (
        <View style={{ marginTop: space(6) }}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
            <Label>{t('linkPreview.recentLinks')}</Label>
            <Pressable accessibilityRole="button" onPress={recent.clear} hitSlop={8}>
              <Text style={[font.small, { color: colors.textFaint, fontWeight: '700' }]}>{t('common.clear')}</Text>
            </Pressable>
          </View>
          <View style={{ gap: space(2) }}>
            {recent.items.map((r) => {
              const v = VERDICT[r.verdict]
              return (
                <Pressable
                  key={r.url}
                  accessibilityRole="button"
                  accessibilityLabel={t('linkPreview.recentItem', { title: r.title ?? host(r.url), verdict: t(v.label) })}
                  onPress={() => run(r.url)}
                  style={({ pressed }) => [styles.recent, pressed && { backgroundColor: 'rgba(30,41,59,0.95)' }]}
                >
                  <Icon name={v.icon} size={15} color={v.color} />
                  <View style={{ flex: 1 }}>
                    <Text numberOfLines={1} style={{ color: colors.text, fontWeight: '700' }}>
                      {r.title ?? host(r.url)}
                    </Text>
                    <Text numberOfLines={1} style={[font.tiny, { color: colors.textFaint }]}>
                      {host(r.url)} · {timeAgo(r.at, t)}
                    </Text>
                  </View>
                </Pressable>
              )
            })}
          </View>
        </View>
      )}
    </ToolScreen>
  )
}

function Report({ result }: { result: Extract<LinkPreviewResult, { status: 'ok' }> }) {
  const { t } = useI18n()
  const v = VERDICT[result.verdict]
  const { meta, image } = result
  const count = (l: Issue['level']) => result.issues.filter((i) => i.level === l).length
  const details: [string, string | null][] = [
    [t('linkPreview.detailTitle'), meta.og.title ?? meta.title],
    [t('linkPreview.detailDescription'), meta.og.description ?? meta.description],
    [
      t('linkPreview.detailImage'),
      image
        ? [
            image.width && image.height ? `${image.width}×${image.height}` : t('linkPreview.unknownSize'),
            image.bytes ? formatBytes(image.bytes) : null,
            image.type,
          ]
            .filter(Boolean)
            .join(' · ')
        : null,
    ],
    [t('linkPreview.detailCanonical'), meta.canonical],
    [t('linkPreview.detailSiteName'), meta.og.siteName],
    [t('linkPreview.detailLanguage'), meta.lang],
  ]
  return (
    <View style={{ gap: space(4), marginTop: space(4) }}>
      <View style={[styles.verdict, { borderColor: alpha(v.color, 0.3), backgroundColor: alpha(v.color, 0.08) }]}>
        <Icon name={v.icon} size={28} color={v.color} />
        <View style={{ flex: 1 }}>
          <Text style={{ color: v.color, fontSize: 18, fontWeight: '800' }}>{t(v.label)}</Text>
          <Text numberOfLines={1} style={[font.tiny, { color: colors.textMuted }]}>
            {result.finalUrl !== result.url
              ? t('linkPreview.httpLineRedirected', { status: result.httpStatus, ms: result.responseMs, host: host(result.finalUrl) })
              : t('linkPreview.httpLine', { status: result.httpStatus, ms: result.responseMs })}
          </Text>
          <Text style={[font.tiny, { color: colors.textMuted }]}>
            {t('linkPreview.problems', { count: count('error') })} · {t('linkPreview.warnings', { count: count('warn') })} ·{' '}
            {t('linkPreview.tips', { count: count('info') })}
          </Text>
        </View>
      </View>

      {result.issues.length > 0 && (
        <Card>
          <Label>{t('linkPreview.whatToFix')}</Label>
          <View style={{ gap: space(2) }}>
            {result.issues.map((issue) => {
              const s = ISSUE[issue.level]
              return (
                <View
                  key={issue.message}
                  style={styles.issue}
                  accessibilityLabel={t('linkPreview.issueLabel', { level: t(s.label), message: coreText(issue.message, t) })}
                >
                  <Icon name={s.icon} size={14} color={s.color} style={{ marginTop: 2 }} />
                  <Text style={[font.small, { color: colors.textSoft, flex: 1 }]}>{coreText(issue.message, t)}</Text>
                </View>
              )
            })}
          </View>
        </Card>
      )}

      <Card>
        <Label>{t('linkPreview.howItLooks')}</Label>
        <PlatformPreviews meta={meta} finalUrl={result.finalUrl} />
      </Card>

      <Card>
        <Label>{t('linkPreview.details')}</Label>
        {details.map(([label, value]) => (
          <View key={label} style={styles.detail}>
            <Text style={[font.tiny, { color: colors.textFaint }]}>{label}</Text>
            <Text selectable style={[font.small, { color: value ? colors.text : colors.textDim }]}>
              {value ?? t('linkPreview.notSet')}
            </Text>
          </View>
        ))}
        {meta.tags.length > 0 && (
          <View style={{ marginTop: space(4), gap: 6 }}>
            <Text style={[font.tiny, { color: colors.textFaint }]}>{t('linkPreview.allShareTags', { count: meta.tags.length })}</Text>
            {meta.tags.map((t, i) => (
              <Text key={`${t.key}-${i}`} selectable style={[font.mono, { fontSize: 12, color: colors.textSoft }]}>
                <Text style={{ color: '#fde68a' }}>{t.key}</Text> {t.value}
              </Text>
            ))}
          </View>
        )}
      </Card>
    </View>
  )
}

const styles = StyleSheet.create({
  verdict: { flexDirection: 'row', alignItems: 'center', gap: space(4), padding: space(5), borderRadius: radius.xl, borderWidth: 1 },
  issue: { flexDirection: 'row', gap: space(3), padding: space(3), borderRadius: radius.md, backgroundColor: 'rgba(0,0,0,0.3)' },
  detail: { gap: 2, paddingVertical: space(2), borderBottomWidth: 1, borderBottomColor: 'rgba(255,255,255,0.05)' },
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
