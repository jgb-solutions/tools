import {
  generatePassphrase,
  generatePassword,
  PASSPHRASE_WORDS,
  passphraseEntropy,
  PASSWORD_LENGTH,
  passwordEntropy,
  strengthOf,
  type PassphraseOptions,
  type PasswordOptions,
} from '@jgb/core/password'
import * as Clipboard from 'expo-clipboard'
import { useState } from 'react'
import { Text, View } from 'react-native'
import { Icon } from '@/components/Icon'
import { ToolScreen } from '@/components/ToolScreen'
import { Button, Card, Label, Pill, Segmented, Stepper, ToggleRow } from '@/components/ui'
import { track } from '@/lib/api'
import { crackTimeText, strengthLabel } from '@/lib/core-text'
import { useT } from '@/lib/i18n'
import { colors, font, radius, space } from '@/theme'
import { toolById } from '@/tools'

type Mode = 'password' | 'passphrase'

const STRENGTH = { 1: '#f43f5e', 2: '#fbbf24', 3: '#10b981', 4: '#34d399' } as const

const CHAR_TYPES = [
  { key: 'upper', label: 'password.upper' },
  { key: 'lower', label: 'password.lower' },
  { key: 'digits', label: 'password.digits' },
  { key: 'symbols', label: 'password.symbols' },
] as const

const SEPARATORS = [
  { value: '-', label: 'password.separators.hyphen' },
  { value: ' ', label: 'password.separators.space' },
  { value: '.', label: 'password.separators.dot' },
  { value: '_', label: 'password.separators.underscore' },
  { value: '', label: 'password.separators.none' },
] as const

export default function PasswordGenerator() {
  const t = useT()
  const tool = toolById('password')
  const [mode, setMode] = useState<Mode>('password')
  const [pw, setPw] = useState<PasswordOptions>({
    length: PASSWORD_LENGTH.default,
    lower: true,
    upper: true,
    digits: true,
    symbols: true,
    avoidAmbiguous: false,
  })
  const [pp, setPp] = useState<PassphraseOptions>({
    words: PASSPHRASE_WORDS.default,
    separator: '-',
    capitalize: true,
    includeNumber: true,
  })
  const [value, setValue] = useState(() => generatePassword(pw))
  const [copied, setCopied] = useState(false)

  // A new one whenever the type or an option changes.
  const regenerate = (m = mode, p = pw, f = pp) => {
    setValue(m === 'password' ? generatePassword(p) : generatePassphrase(f))
    setCopied(false)
  }
  const changeMode = (m: Mode) => {
    setMode(m)
    regenerate(m)
  }
  const changePw = (next: PasswordOptions) => {
    setPw(next)
    regenerate('password', next)
  }
  const changePp = (next: PassphraseOptions) => {
    setPp(next)
    regenerate('passphrase', pw, next)
  }

  const copy = async () => {
    await Clipboard.setStringAsync(value)
    setCopied(true)
    setTimeout(() => setCopied(false), 1500)
    track('password', 'copy', mode)
  }

  const bits = mode === 'password' ? passwordEntropy(pw) : passphraseEntropy(pp)
  const strength = strengthOf(bits)
  const color = STRENGTH[strength.level]
  const onCount = CHAR_TYPES.filter((type) => pw[type.key]).length

  return (
    <ToolScreen tool="password">
      <Card>
        <Segmented
          options={[
            { value: 'password', label: t('password.modePassword') },
            { value: 'passphrase', label: t('password.modePassphrase') },
          ]}
          value={mode}
          onChange={changeMode}
        />

        <View
          style={{
            marginTop: space(4),
            padding: space(4),
            borderRadius: radius.lg,
            backgroundColor: 'rgba(0,0,0,0.55)',
            borderWidth: 1,
            borderColor: colors.border,
          }}
        >
          <Text
            selectable
            accessibilityLabel={mode === 'password' ? t('password.generatedPassword') : t('password.generatedPassphrase')}
            style={[font.mono, { color: colors.text, fontSize: 22, lineHeight: 32, minHeight: 64 }]}
          >
            {value}
          </Text>
          <View style={{ flexDirection: 'row', gap: space(2), marginTop: space(4) }}>
            <Button
              title={copied ? t('common.copied') : t('common.copy')}
              icon={copied ? 'check' : 'copy'}
              onPress={copy}
              gradient={tool.colors.gradient}
              style={{ flex: 1 }}
            />
            <Button
              title={t('password.new')}
              icon="rotate-right"
              onPress={() => regenerate()}
              variant="secondary"
              accessibilityLabel={t('password.generateNew')}
            />
          </View>
        </View>

        <View style={{ marginTop: space(4) }} accessibilityLiveRegion="polite">
          <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
            <Text style={{ color, fontWeight: '800', fontSize: 15 }}>{strengthLabel(strength, t)}</Text>
            <Text style={[font.small, { color: colors.textFaint, fontVariant: ['tabular-nums'] }]}>
              {t('password.bits', { bits: Math.round(bits) })}
            </Text>
          </View>
          <View style={{ flexDirection: 'row', gap: 6, marginTop: space(2) }}>
            {[1, 2, 3, 4].map((n) => (
              <View
                key={n}
                style={{ flex: 1, height: 6, borderRadius: 3, backgroundColor: n <= strength.level ? color : 'rgba(255,255,255,0.1)' }}
              />
            ))}
          </View>
          <Text style={[font.tiny, { color: colors.textMuted, marginTop: space(2) }]}>
            {t('password.crackTime', { time: crackTimeText(bits, t) })}
          </Text>
        </View>

        <View style={{ marginTop: space(4), gap: space(2), borderTopWidth: 1, borderTopColor: colors.border, paddingTop: space(5) }}>
          {mode === 'password' ? (
            <>
              <Label color={tool.colors.accent}>{t('password.options')}</Label>
              <Stepper
                label={t('password.length')}
                value={pw.length}
                min={PASSWORD_LENGTH.min}
                max={PASSWORD_LENGTH.max}
                onChange={(length) => changePw({ ...pw, length })}
              />
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space(2), marginBottom: space(1) }}>
                {[12, 16, 20, 32, 64].map((n) => (
                  <Pill key={n} label={String(n)} active={pw.length === n} onPress={() => changePw({ ...pw, length: n })} />
                ))}
              </View>
              {CHAR_TYPES.map((type) => (
                <ToggleRow
                  key={type.key}
                  label={t(type.label)}
                  value={pw[type.key]}
                  // Keep at least one character type on.
                  disabled={pw[type.key] && onCount === 1}
                  onChange={(v) => changePw({ ...pw, [type.key]: v })}
                  color={tool.colors.gradient[0]}
                />
              ))}
              <ToggleRow
                label={t('password.avoidAmbiguous')}
                value={pw.avoidAmbiguous}
                onChange={(v) => changePw({ ...pw, avoidAmbiguous: v })}
                color={tool.colors.gradient[0]}
              />
            </>
          ) : (
            <>
              <Label color={tool.colors.accent}>{t('password.options')}</Label>
              <Stepper
                label={t('common.words')}
                value={pp.words}
                min={PASSPHRASE_WORDS.min}
                max={PASSPHRASE_WORDS.max}
                onChange={(words) => changePp({ ...pp, words })}
              />
              <Text style={[font.small, { color: colors.textSoft, fontWeight: '600', marginTop: space(2) }]}>
                {t('password.separator')}
              </Text>
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space(2), marginBottom: space(1) }}>
                {SEPARATORS.map((s) => (
                  <Pill
                    key={s.label}
                    label={t(s.label)}
                    active={pp.separator === s.value}
                    onPress={() => changePp({ ...pp, separator: s.value })}
                  />
                ))}
              </View>
              <ToggleRow
                label={t('password.capitalize')}
                value={pp.capitalize}
                onChange={(v) => changePp({ ...pp, capitalize: v })}
                color={tool.colors.gradient[0]}
              />
              <ToggleRow
                label={t('password.addNumber')}
                value={pp.includeNumber}
                onChange={(v) => changePp({ ...pp, includeNumber: v })}
                color={tool.colors.gradient[0]}
              />
            </>
          )}
        </View>

        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, marginTop: space(4) }}>
          <Icon name="lock" size={12} color="#34d399" />
          <Text style={[font.tiny, { color: colors.textMuted, fontWeight: '600' }]}>{t('password.privacy')}</Text>
        </View>
      </Card>
    </ToolScreen>
  )
}
