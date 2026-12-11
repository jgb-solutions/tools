import { Pressable } from 'react-native'
import { Icon } from '@/components/Icon'
import { tap } from '@/components/ui'
import { useT } from '@/lib/i18n'
import { openMenu, useMenuOpen } from '@/lib/menu'
import { colors } from '@/theme'

/**
 * The button at the right of every header, always last (the app shell shared by our apps): a gear that opens Settings, the side menu, from the right. A 44×44 touch target.
 */
export function MenuButton() {
  const t = useT()
  const expanded = useMenuOpen()
  return (
    <Pressable
      onPress={() => {
        tap()
        openMenu()
      }}
      accessibilityRole="button"
      accessibilityLabel={t('menu.open')}
      accessibilityState={{ expanded }}
      hitSlop={6}
      android_ripple={{ color: 'rgba(247,150,29,0.16)', borderless: true, radius: 22 }}
      style={({ pressed }) => [{ width: 44, height: 44, alignItems: 'center', justifyContent: 'center' }, pressed && { opacity: 0.6 }]}
    >
      <Icon name="gear" size={22} color={colors.text} />
    </Pressable>
  )
}
