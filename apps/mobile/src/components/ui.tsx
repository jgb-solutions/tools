import * as Haptics from 'expo-haptics'
import { LinearGradient } from 'expo-linear-gradient'
import type { ComponentRef, ReactNode, Ref } from 'react'
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
  type StyleProp,
  type TextInputProps,
  type ViewStyle,
} from 'react-native'
import { useT } from '@/lib/i18n'
import { alpha, colors, font, radius, space } from '@/theme'
import { Icon } from './Icon'

/** Light tap feedback for primary actions. */
export const tap = () => Haptics.selectionAsync().catch(() => {})

export function Card({ children, style, padded = true }: { children: ReactNode; style?: StyleProp<ViewStyle>; padded?: boolean }) {
  return <View style={[styles.card, padded && { padding: space(4) }, style]}>{children}</View>
}

export function Label({ children, color = colors.textMuted }: { children: ReactNode; color?: string }) {
  return <Text style={[font.label, { color, marginBottom: space(2), paddingLeft: 2 }]}>{children}</Text>
}

export function SectionTitle({ children }: { children: ReactNode }) {
  return (
    <Text style={[font.label, { color: colors.textMuted, textAlign: 'center', marginBottom: space(4), letterSpacing: 2.4 }]}>
      {children}
    </Text>
  )
}

type ButtonProps = {
  title: string
  icon?: string
  onPress: () => void
  variant?: 'primary' | 'secondary' | 'ghost'
  /** Gradient for the primary button (defaults to the brand purple → pink). */
  gradient?: readonly string[]
  disabled?: boolean
  loading?: boolean
  style?: StyleProp<ViewStyle>
  accessibilityLabel?: string
  compact?: boolean
}

export function Button({
  title,
  icon,
  onPress,
  variant = 'primary',
  gradient,
  disabled,
  loading,
  style,
  accessibilityLabel,
  compact,
}: ButtonProps) {
  const inactive = disabled || loading
  const height = compact ? 40 : 52
  const content = (
    <View style={[styles.buttonInner, { height }]}>
      {loading ? (
        <ActivityIndicator color="#fff" />
      ) : (
        icon && <Icon name={icon} size={compact ? 13 : 15} color={variant === 'primary' ? '#fff' : colors.textSoft} />
      )}
      <Text style={[styles.buttonText, compact && { fontSize: 14 }, variant !== 'primary' && { color: colors.textSoft }]}>{title}</Text>
    </View>
  )
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? title}
      accessibilityState={{ disabled: !!inactive, busy: !!loading }}
      disabled={inactive}
      onPress={() => {
        if (variant === 'primary') tap()
        onPress()
      }}
      style={({ pressed }) => [{ opacity: inactive ? 0.45 : pressed ? 0.85 : 1, transform: [{ scale: pressed ? 0.98 : 1 }] }, style]}
    >
      {variant === 'primary' ? (
        <LinearGradient
          colors={(gradient ?? colors.brand) as [string, string, ...string[]]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.buttonShape}
        >
          {content}
        </LinearGradient>
      ) : (
        <View style={[styles.buttonShape, variant === 'secondary' ? styles.secondary : null]}>{content}</View>
      )}
    </Pressable>
  )
}

type FieldProps = TextInputProps & {
  ref?: Ref<ComponentRef<typeof TextInput>>

  label?: string
  accent?: string
  icon?: string
  hint?: string | null
  error?: string | null
  trailing?: ReactNode
}

export function Field({ label, accent, icon, hint, error, trailing, style, ...input }: FieldProps) {
  return (
    <View>
      {label && <Label color={accent}>{label}</Label>}
      <View style={[styles.inputWrap, error ? { borderColor: alpha('#f43f5e', 0.5) } : null]}>
        {icon && <Icon name={icon} size={15} color={colors.textFaint} style={{ marginLeft: space(4) }} />}
        <TextInput
          placeholderTextColor={colors.textDim}
          selectionColor={accent}
          autoCorrect={false}
          accessibilityLabel={label}
          {...input}
          style={[styles.input, icon ? { paddingLeft: space(3) } : null, style]}
        />
        {trailing}
      </View>
      {(error || hint) && (
        <Text style={[font.tiny, { color: error ? colors.bad : colors.textFaint, marginTop: space(2), paddingLeft: 4 }]}>
          {error ?? hint}
        </Text>
      )}
    </View>
  )
}

/** Tappable pill, e.g. a category or an option. */
export function Pill({
  label,
  count,
  active,
  onPress,
  disabled,
  icon,
}: {
  label: string
  count?: number
  active?: boolean
  onPress: () => void
  disabled?: boolean
  icon?: string
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected: active, disabled }}
      accessibilityLabel={count === undefined ? label : `${label} ${count}`}
      disabled={disabled}
      onPress={() => {
        tap()
        onPress()
      }}
      style={({ pressed }) => [
        styles.pill,
        active ? styles.pillActive : null,
        disabled ? { opacity: 0.35 } : null,
        pressed && !active ? { backgroundColor: 'rgba(255,255,255,0.12)' } : null,
      ]}
    >
      {icon && <Icon name={icon} size={12} color={active ? '#0f172a' : colors.textFaint} />}
      <Text style={[styles.pillText, active && { color: '#020617' }]}>{label}</Text>
      {count !== undefined && <Text style={[styles.pillCount, active && { color: '#475569' }]}>{count}</Text>}
    </Pressable>
  )
}

/** Two or more mutually exclusive options. */
export function Segmented<T extends string>({
  options,
  value,
  onChange,
}: {
  options: { value: T; label: string }[]
  value: T
  onChange: (v: T) => void
}) {
  return (
    <View style={styles.segmented} accessibilityRole="tablist">
      {options.map((o) => {
        const active = o.value === value
        return (
          <Pressable
            key={o.value}
            accessibilityRole="tab"
            accessibilityState={{ selected: active }}
            onPress={() => {
              tap()
              onChange(o.value)
            }}
            style={[styles.segment, active && styles.segmentActive]}
          >
            <Text style={[styles.segmentText, active && { color: '#020617' }]}>{o.label}</Text>
          </Pressable>
        )
      })}
    </View>
  )
}

export function ToggleRow({
  label,
  value,
  onChange,
  disabled,
  color,
}: {
  label: string
  value: boolean
  onChange: (v: boolean) => void
  disabled?: boolean
  color?: string
}) {
  return (
    <View style={[styles.toggleRow, disabled && { opacity: 0.55 }]}>
      <Text style={[font.small, { color: colors.textSoft, fontWeight: '600', flex: 1 }]}>{label}</Text>
      <Switch
        accessibilityLabel={label}
        value={value}
        onValueChange={onChange}
        disabled={disabled}
        trackColor={{ true: color ?? colors.good, false: 'rgba(255,255,255,0.15)' }}
        ios_backgroundColor="rgba(255,255,255,0.15)"
      />
    </View>
  )
}

/** − value + control for small numbers (lengths, word counts). */
export function Stepper({
  label,
  value,
  min,
  max,
  step = 1,
  onChange,
  format,
}: {
  label: string
  value: number
  min: number
  max: number
  step?: number
  onChange: (v: number) => void
  format?: (v: number) => string
}) {
  const t = useT()
  const set = (v: number) => {
    tap()
    onChange(Math.min(max, Math.max(min, v)))
  }
  return (
    <View style={styles.toggleRow}>
      <Text style={[font.small, { color: colors.textSoft, fontWeight: '600', flex: 1 }]}>{label}</Text>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: space(2) }}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t('ui.decrease', { label })}
          disabled={value <= min}
          onPress={() => set(value - step)}
          style={[styles.stepBtn, value <= min && { opacity: 0.35 }]}
        >
          <Icon name="minus" size={12} color={colors.textSoft} />
        </Pressable>
        <Text
          accessibilityLabel={`${label}: ${value}`}
          style={{ color: colors.text, fontSize: 17, fontWeight: '800', minWidth: 44, textAlign: 'center', fontVariant: ['tabular-nums'] }}
        >
          {format ? format(value) : value}
        </Text>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t('ui.increase', { label })}
          disabled={value >= max}
          onPress={() => set(value + step)}
          style={[styles.stepBtn, value >= max && { opacity: 0.35 }]}
        >
          <Icon name="plus" size={12} color={colors.textSoft} />
        </Pressable>
      </View>
    </View>
  )
}

export function Notice({
  tone = 'info',
  icon,
  title,
  children,
}: {
  tone?: 'good' | 'warn' | 'bad' | 'info'
  icon?: string
  title?: string
  children?: ReactNode
}) {
  const c = { good: colors.good, warn: colors.warn, bad: colors.bad, info: colors.info }[tone]
  return (
    <View style={[styles.notice, { backgroundColor: alpha(toHex(c), 0.1), borderColor: alpha(toHex(c), 0.25) }]} accessibilityRole="alert">
      {icon && <Icon name={icon} size={16} color={c} style={{ marginTop: 2 }} />}
      <View style={{ flex: 1, gap: 2 }}>
        {title && <Text style={{ color: c, fontWeight: '800', fontSize: 16 }}>{title}</Text>}
        {typeof children === 'string' ? <Text style={[font.small, { color: colors.textMuted }]}>{children}</Text> : children}
      </View>
    </View>
  )
}

export function EmptyState({ icon, text }: { icon: string; text: string }) {
  return (
    <View style={styles.empty}>
      <Icon name={icon} size={30} color={colors.textDim} />
      <Text style={[font.small, { color: colors.textFaint, textAlign: 'center' }]}>{text}</Text>
    </View>
  )
}

const toHex = (c: string) => (c.startsWith('#') ? c : '#ffffff')

export const styles = StyleSheet.create({
  card: {
    backgroundColor: 'rgba(15,23,42,0.92)',
    borderRadius: radius.lg,
    borderCurve: 'continuous',
    borderWidth: 1,
    borderColor: colors.border,
  },
  buttonShape: { borderRadius: radius.md, overflow: 'hidden' },
  buttonInner: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: space(2), paddingHorizontal: space(5) },
  buttonText: { color: '#fff', fontSize: 16, fontWeight: '700' },
  secondary: { borderWidth: 1, borderColor: colors.borderStrong, backgroundColor: 'rgba(255,255,255,0.04)' },
  inputWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.input,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    minHeight: 54,
  },
  input: { flex: 1, color: colors.text, fontSize: 17, paddingHorizontal: space(4), paddingVertical: space(3) },
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: colors.borderStrong,
    backgroundColor: 'rgba(255,255,255,0.05)',
  },
  pillActive: { backgroundColor: '#fff', borderColor: '#fff' },
  pillText: { color: colors.textSoft, fontSize: 14, fontWeight: '700' },
  pillCount: { color: colors.textFaint, fontSize: 14, fontWeight: '600', fontVariant: ['tabular-nums'] },
  segmented: { flexDirection: 'row', backgroundColor: 'rgba(0,0,0,0.4)', borderRadius: radius.md, padding: 4, gap: 4 },
  segment: { flex: 1, alignItems: 'center', paddingVertical: 10, borderRadius: 12 },
  segmentActive: { backgroundColor: '#fff' },
  segmentText: { color: colors.textSoft, fontWeight: '700', fontSize: 15 },
  toggleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space(3),
    paddingHorizontal: space(4),
    paddingVertical: space(3),
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.overlay,
    minHeight: 54,
  },
  stepBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255,255,255,0.1)',
  },
  notice: { flexDirection: 'row', gap: space(3), padding: space(4), borderRadius: radius.lg, borderWidth: 1 },
  empty: {
    alignItems: 'center',
    gap: space(3),
    paddingVertical: space(10),
    paddingHorizontal: space(6),
    borderRadius: radius.lg,
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: colors.borderStrong,
  },
})
