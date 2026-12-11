import { BRAND_COLORS } from '@jgb/core/brand'
import { Tabs } from 'expo-router/tabs'
import { View, type ColorValue } from 'react-native'
import { Icon } from '@/components/Icon'
import { Logo } from '@/components/Logo'
import { MenuButton } from '@/components/MenuButton'
import { useT } from '@/lib/i18n'
import { colors } from '@/theme'

const header = {
  headerStyle: { backgroundColor: colors.bg },
  headerTintColor: '#fff',
  headerTitleStyle: { fontWeight: '700' as const },
  headerShadowVisible: false,
}
const logoTitle = () => <Logo height={20} />
const menuButton = () => <MenuButton />
function tabIcon(name: string) {
  // React Native 0.88 types the tab's color as ColorValue (may be a platform color or null);
  // our tabs always pass a plain color string.
  // The active tab sits on a soft orange pill.
  return function TabIcon({ color, size, focused }: { color: ColorValue; size: number; focused: boolean }) {
    return (
      <View
        style={{
          width: 56,
          height: 30,
          borderRadius: 15,
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: focused ? 'rgba(247,150,29,0.16)' : 'transparent',
        }}
      >
        <Icon name={name} size={size - 4} color={typeof color === 'string' ? color : undefined} />
      </View>
    )
  }
}

/** The main pages behind a bottom tab bar: Tools and Guides. The menu button sits at the right of the header. */
export default function MainLayout() {
  const t = useT()
  return (
    <Tabs
      screenOptions={{
        ...header,
        headerTitleAlign: 'left',
        headerRight: menuButton,
        sceneStyle: { backgroundColor: colors.bg },
        tabBarActiveTintColor: BRAND_COLORS.orange,
        tabBarInactiveTintColor: colors.textFaint,
        tabBarLabelStyle: { fontSize: 11, fontWeight: '600', marginTop: 2 },
        tabBarStyle: { backgroundColor: colors.surface, borderTopColor: colors.border },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: t('tabs.tools'),
          headerTitle: logoTitle,
          tabBarIcon: tabIcon('table-cells-large'),
        }}
      />
      <Tabs.Screen name="guides" options={{ title: t('tabs.guides'), tabBarIcon: tabIcon('book-open') }} />
    </Tabs>
  )
}
