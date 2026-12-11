import { analyzeText } from '@jgb/core/word-count'
import * as Clipboard from 'expo-clipboard'
import { useDeferredValue, useMemo, useState } from 'react'
import { Text, View } from 'react-native'
import { Icon } from '@/components/Icon'
import { ToolScreen } from '@/components/ToolScreen'
import { Button, Card, Field, Label } from '@/components/ui'
import { track } from '@/lib/api'
import { duration } from '@/lib/core-text'
import { useT } from '@/lib/i18n'
import { colors, font, radius, space } from '@/theme'
import { toolById } from '@/tools'

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <View
      accessible
      accessibilityLabel={`${label}: ${value}`}
      style={{
        width: '48%',
        padding: space(3),
        borderRadius: radius.lg,
        backgroundColor: 'rgba(0,0,0,0.4)',
        borderWidth: 1,
        borderColor: colors.border,
      }}
    >
      <Text style={[font.tiny, { color: colors.textMuted, fontWeight: '700', textTransform: 'uppercase' }]}>{label}</Text>
      <Text style={{ color: colors.text, fontSize: 22, fontWeight: '900', fontVariant: ['tabular-nums'], marginTop: 2 }}>{value}</Text>
    </View>
  )
}

export default function WordCounter() {
  const t = useT()
  const tool = toolById('word-counter')
  const [text, setText] = useState('')
  const [copied, setCopied] = useState(false)

  // The box updates at once; the counts follow when the phone has a moment, so typing never lags.
  const deferred = useDeferredValue(text)
  // Hermes may lack Intl.Segmenter: analyzeText then switches to its plain fallback by itself.
  const a = useMemo(() => analyzeText(deferred), [deferred])
  const n = (v: number) => v.toLocaleString('en-US')

  const copy = async () => {
    if (!text) return
    await Clipboard.setStringAsync(text)
    setCopied(true)
    setTimeout(() => setCopied(false), 1500)
    track('word-counter', 'copy')
  }

  const clear = () => {
    if (!text) return
    setText('')
    setCopied(false)
    track('word-counter', 'clear')
  }

  return (
    <ToolScreen tool="word-counter">
      <Card>
        <Field
          label={t('wordCounter.yourText')}
          accent={tool.colors.accent}
          value={text}
          onChangeText={setText}
          placeholder={t('wordCounter.placeholder')}
          multiline
          autoCorrect
          style={{ minHeight: 180, textAlignVertical: 'top' }}
        />
        <View style={{ flexDirection: 'row', gap: space(2), marginTop: space(3) }}>
          <Button
            title={copied ? t('common.copied') : t('wordCounter.copyText')}
            icon={copied ? 'check' : 'copy'}
            onPress={copy}
            disabled={!text}
            gradient={tool.colors.gradient}
            style={{ flex: 1 }}
          />
          <Button title={t('common.clear')} icon="eraser" onPress={clear} disabled={!text} variant="secondary" />
        </View>

        <View
          accessibilityLiveRegion="polite"
          style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: space(2), marginTop: space(4) }}
        >
          <Stat label={t('common.words')} value={n(a.words)} />
          <Stat label={t('wordCounter.characters')} value={n(a.characters)} />
          <Stat label={t('wordCounter.noSpaces')} value={n(a.charactersNoSpaces)} />
          <Stat label={t('wordCounter.sentences')} value={n(a.sentences)} />
          <Stat label={t('wordCounter.paragraphs')} value={n(a.paragraphs)} />
          <Stat label={t('wordCounter.readingTime')} value={duration(a.readingSeconds, t)} />
          <Stat label={t('wordCounter.speakingTime')} value={duration(a.speakingSeconds, t)} />
        </View>

        <View style={{ marginTop: space(4), borderTopWidth: 1, borderTopColor: colors.border, paddingTop: space(5) }}>
          <Label color={tool.colors.accent}>{t('wordCounter.topKeywords')}</Label>
          {a.keywords.length === 0 ? (
            <Text style={[font.small, { color: colors.textMuted }]}>{t('wordCounter.keywordsHint')}</Text>
          ) : (
            <View style={{ gap: space(2) }}>
              {a.keywords.map((k) => (
                <View key={k.word} style={{ flexDirection: 'row', alignItems: 'center', gap: space(3) }}>
                  <Text numberOfLines={1} style={[font.small, { color: colors.text, fontWeight: '600', width: 110 }]}>
                    {k.word}
                  </Text>
                  <View style={{ flex: 1, height: 6, borderRadius: 3, backgroundColor: 'rgba(255,255,255,0.1)', overflow: 'hidden' }}>
                    <View style={{ width: `${Math.min(100, k.percent)}%`, height: 6, backgroundColor: tool.colors.gradient[0] }} />
                  </View>
                  <Text style={[font.small, { color: colors.text, width: 26, textAlign: 'right', fontVariant: ['tabular-nums'] }]}>
                    {k.count}
                  </Text>
                  <Text style={[font.small, { color: colors.textMuted, width: 50, textAlign: 'right', fontVariant: ['tabular-nums'] }]}>
                    {k.percent}%
                  </Text>
                </View>
              ))}
            </View>
          )}
        </View>

        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, marginTop: space(4) }}>
          <Icon name="lock" size={12} color={tool.colors.gradient[0]} />
          <Text style={[font.tiny, { color: colors.textMuted, fontWeight: '600' }]}>{t('wordCounter.privacy')}</Text>
        </View>
      </Card>
    </ToolScreen>
  )
}
