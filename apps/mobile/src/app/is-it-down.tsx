import type { CheckResult } from '@jgb/core/api'
import * as z from 'zod'
import { useRef, useState, type ComponentRef } from 'react'
import { ActivityIndicator, Pressable, StyleSheet, Text, View, type TextInput } from 'react-native'
import { Icon } from '@/components/Icon'
import { ToolScreen } from '@/components/ToolScreen'
import { Button, Card, EmptyState, Field, Label } from '@/components/ui'
import { rateLimitedFor } from '@jgb/core/rpc/errors'
import { errorMessage, rpc } from '@/lib/api'
import { coreText, waitIn } from '@/lib/core-text'
import { useI18n } from '@/lib/i18n'
import { timeAgo } from '@/lib/time'
import { useRecentList } from '@/lib/storage'
import { alpha, colors, font, radius, space } from '@/theme'
import { toolById } from '@/tools'

/** What the screen shows: a check result, or that this device hit the rate limit. */
type Shown = CheckResult | { status: 'limited'; retryAfterSec: number }

const RecentSchema = z.object({ url: z.string(), status: z.enum(['up', 'down', 'unreachable']), at: z.string() })
type Recent = z.infer<typeof RecentSchema>

const STATUS = {
  up: { color: '#10b981', icon: 'check', title: 'isItDown.statusUpTitle', label: 'isItDown.statusUp' },
  down: { color: '#f59e0b', icon: 'triangle-exclamation', title: 'isItDown.statusDownTitle', label: 'isItDown.statusDown' },
  unreachable: { color: '#ef4444', icon: 'xmark', title: 'isItDown.statusUnreachableTitle', label: 'isItDown.statusUnreachable' },
} as const

const host = (url: string) => {
  try {
    return new URL(url).host
  } catch {
    return url
  }
}

export default function IsItDown() {
  const { t } = useI18n()
  const tool = toolById('is-it-down')
  const [url, setUrl] = useState('')
  const [checking, setChecking] = useState(false)
  const [result, setResult] = useState<Shown | null>(null)
  const recent = useRecentList<Recent>('isItDown.recent', RecentSchema, (r) => r.url, 8)
  const inputRef = useRef<ComponentRef<typeof TextInput>>(null)

  const check = async (target = url) => {
    if (!target.trim()) {
      inputRef.current?.focus()
      return
    }
    setUrl(target)
    setChecking(true)
    setResult(null)
    try {
      const r = await rpc.isItDown.check({ url: target.trim() })
      setResult(r)
      if (!(r.status === 'unreachable' && r.responseMs === 0)) {
        recent.add({ url: r.url, status: r.status, at: new Date().toISOString() })
      }
    } catch (e) {
      const wait = rateLimitedFor(e)
      setResult(
        wait !== null
          ? { status: 'limited', retryAfterSec: wait }
          : { status: 'unreachable', url: target, error: errorMessage(e, t), responseMs: 0 },
      )
    } finally {
      setChecking(false)
    }
  }

  return (
    <ToolScreen tool="is-it-down">
      <Card>
        <Field
          ref={inputRef}
          label={t('isItDown.websiteUrl')}
          accent={tool.colors.accent}
          icon="server"
          value={url}
          onChangeText={setUrl}
          placeholder="example.com"
          autoCapitalize="none"
          keyboardType="url"
          returnKeyType="go"
          onSubmitEditing={() => check()}
          style={[font.mono, { fontSize: 18 }]}
        />
        <Button
          title={checking ? t('isItDown.pinging') : t('isItDown.checkStatus')}
          icon="bolt"
          onPress={() => check()}
          loading={checking}
          gradient={tool.colors.gradient}
          style={{ marginTop: space(4) }}
        />

        <View accessibilityLiveRegion="polite" style={{ marginTop: result || checking ? space(5) : 0 }}>
          {checking && (
            <View style={{ alignItems: 'center', paddingVertical: space(8), gap: space(3) }}>
              <ActivityIndicator color={tool.colors.accent} size="large" />
              <Text style={{ color: colors.text, fontWeight: '600' }}>{t('isItDown.pingingServer')}</Text>
            </View>
          )}
          {!checking && result && <ResultView result={result} />}
        </View>
      </Card>

      <View style={{ marginTop: space(6) }}>
        <View style={styles.recentHead}>
          <Label>{t('isItDown.recentChecks')}</Label>
          {recent.items.length > 0 && (
            <Pressable accessibilityRole="button" onPress={recent.clear} hitSlop={8}>
              <Text style={[font.small, { color: colors.textFaint, fontWeight: '700' }]}>{t('common.clear')}</Text>
            </Pressable>
          )}
        </View>
        {recent.items.length === 0 ? (
          <EmptyState icon="clock" text={t('isItDown.recentEmpty')} />
        ) : (
          <View style={{ gap: space(2) }}>
            {recent.items.map((r) => {
              const s = STATUS[r.status]
              return (
                <Pressable
                  key={r.url}
                  accessibilityRole="button"
                  accessibilityLabel={t('isItDown.checkAgain', { host: host(r.url), result: t(s.label) })}
                  onPress={() => check(r.url)}
                  style={({ pressed }) => [styles.recent, pressed && { backgroundColor: 'rgba(30,41,59,0.95)' }]}
                >
                  <View style={[styles.dot, { backgroundColor: s.color }]} />
                  <Text style={[font.mono, { color: colors.text, flex: 1, fontSize: 15 }]} numberOfLines={1}>
                    {host(r.url)}
                  </Text>
                  <Text style={[font.tiny, { color: colors.textFaint }]}>{timeAgo(r.at, t)}</Text>
                  <Icon name="rotate-right" size={12} color={colors.textFaint} />
                </Pressable>
              )
            })}
          </View>
        )}
      </View>
    </ToolScreen>
  )
}

function ResultView({ result }: { result: Shown }) {
  const { t } = useI18n()
  if (result.status === 'limited') {
    const wait = waitIn(result.retryAfterSec, t)
    return <Banner color="#f59e0b" icon="hourglass-half" title={t('isItDown.slowDown')} text={t('isItDown.limited', { wait })} />
  }
  const s = STATUS[result.status]
  if (result.status === 'unreachable')
    return <Banner color={s.color} icon={s.icon} title={t(s.title)} text={coreText(result.error, t)} domain={result.domain} />
  const redirected = result.finalUrl !== result.url
  const lines = [
    t(result.status === 'up' ? 'isItDown.justYou' : 'isItDown.serverError'),
    t('isItDown.answered', { host: host(result.url), status: result.httpStatus, ms: result.responseMs }),
    redirected ? t('isItDown.redirected', { host: host(result.finalUrl) }) : null,
  ]
  return <Banner color={s.color} icon={s.icon} title={t(s.title)} text={lines.filter(Boolean).join('\n')} domain={result.domain} />
}

function Banner({
  color,
  icon,
  title,
  text,
  domain,
}: {
  color: string
  icon: string
  title: string
  text: string
  domain?: { checks: number; upPercent: number; lastDownAt: string | null }
}) {
  const { t } = useI18n()
  const stats =
    domain && domain.checks >= 2
      ? [
          t('isItDown.checkedTimes', { count: domain.checks }),
          t('isItDown.upPercent', { percent: domain.upPercent }),
          domain.lastDownAt ? t('isItDown.lastDown', { time: timeAgo(domain.lastDownAt, t) }) : null,
        ]
          .filter(Boolean)
          .join(' · ')
      : null
  return (
    <View style={[styles.banner, { backgroundColor: alpha(color, 0.1), borderColor: alpha(color, 0.25) }]}>
      <View style={[styles.bannerIcon, { backgroundColor: color, shadowColor: color }]}>
        <Icon name={icon} size={24} color="#fff" />
      </View>
      <Text style={{ color, fontSize: 24, fontWeight: '800' }}>{title}</Text>
      <Text style={[font.body, { color: colors.textMuted, textAlign: 'center' }]}>{text}</Text>
      {stats && <Text style={[font.small, { color: colors.textFaint, textAlign: 'center' }]}>{stats}</Text>}
    </View>
  )
}

const styles = StyleSheet.create({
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
  dot: { width: 10, height: 10, borderRadius: 5 },
  banner: {
    alignItems: 'center',
    gap: space(2),
    paddingVertical: space(7),
    paddingHorizontal: space(4),
    borderRadius: radius.lg,
    borderWidth: 1,
  },
  bannerIcon: {
    width: 60,
    height: 60,
    borderRadius: 30,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: space(2),
    shadowOpacity: 0.4,
    shadowRadius: 14,
    shadowOffset: { width: 0, height: 6 },
  },
})
