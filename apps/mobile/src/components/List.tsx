import { Children, Fragment, type ReactNode } from 'react'
import { Pressable, StyleSheet, Text, View } from 'react-native'
import { colors, font, radius, space } from '@/theme'
import { Icon } from './Icon'
import { tap } from './ui'

/**
 * Native-style grouped list (like iOS Settings): an optional small caps header, rows in a rounded
 * container separated by hairlines, and an optional footer note.
 */
export function Group({ title, footer, children }: { title?: string; footer?: string; children: ReactNode }) {
  const rows = Children.toArray(children)
  return (
    <View style={{ marginBottom: space(5) }}>
      {title && (
        <Text accessibilityRole="header" style={styles.groupTitle}>
          {title}
        </Text>
      )}
      <View style={styles.group}>
        {rows.map((row, i) => (
          <Fragment key={i}>
            {i > 0 && <View style={styles.separator} />}
            {row}
          </Fragment>
        ))}
      </View>
      {footer && <Text style={styles.groupFooter}>{footer}</Text>}
    </View>
  )
}

/** One tappable row: leading icon, title (+ subtitle), and a chevron or custom trailing content. */
export function Row({
  leading,
  title,
  subtitle,
  onPress,
  trailing,
  chevron = true,
  accessibilityRole = 'button',
  selected,
}: {
  leading?: ReactNode
  title: string
  subtitle?: string
  onPress?: () => void
  trailing?: ReactNode
  chevron?: boolean
  accessibilityRole?: 'button' | 'link' | 'radio' | 'switch'
  /** For a choice in a list (radio rows): read out as selected; for a switch row, as on or off. */
  selected?: boolean
}) {
  return (
    <Pressable
      accessibilityRole={accessibilityRole}
      accessibilityLabel={subtitle ? `${title}, ${subtitle}` : title}
      accessibilityState={
        selected === undefined ? undefined : accessibilityRole === 'switch' ? { checked: selected } : { selected, checked: selected }
      }
      onPress={
        onPress &&
        (() => {
          tap()
          onPress()
        })
      }
      style={({ pressed }) => [styles.row, pressed && onPress && { backgroundColor: colors.surfaceRaised }]}
    >
      {leading}
      <View style={{ flex: 1 }}>
        <Text style={styles.rowTitle}>{title}</Text>
        {subtitle && (
          <Text numberOfLines={2} style={styles.rowSubtitle}>
            {subtitle}
          </Text>
        )}
      </View>
      {trailing}
      {chevron && onPress && <Icon name="chevron-right" size={13} color={colors.textDim} />}
    </Pressable>
  )
}

/** A small rounded square with a Font Awesome icon, for rows that aren't tools. */
export function RowIcon({ name, color }: { name: string; color: string }) {
  return (
    <View style={[styles.rowIcon, { backgroundColor: color }]}>
      <Icon name={name} size={14} color="#fff" />
    </View>
  )
}

const styles = StyleSheet.create({
  groupTitle: { ...font.label, fontSize: 12, color: colors.textFaint, marginBottom: space(2), marginLeft: space(4) },
  group: {
    borderRadius: radius.md,
    backgroundColor: colors.surface,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border,
    overflow: 'hidden',
  },
  groupFooter: { ...font.tiny, color: colors.textFaint, marginTop: space(2), marginHorizontal: space(4) },
  separator: { height: StyleSheet.hairlineWidth, backgroundColor: colors.border, marginLeft: space(4) + 32 + space(3) },
  row: { flexDirection: 'row', alignItems: 'center', gap: space(3), paddingHorizontal: space(4), paddingVertical: space(3), minHeight: 56 },
  rowTitle: { color: colors.text, fontSize: 16, fontWeight: '600' },
  rowSubtitle: { ...font.tiny, fontSize: 13, color: colors.textFaint, marginTop: 2 },
  rowIcon: { width: 32, height: 32, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
})
