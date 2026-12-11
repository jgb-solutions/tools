import FontAwesome6 from '@expo/vector-icons/FontAwesome6'
import type { StyleProp, TextStyle } from 'react-native'

const BRANDS = new Set(['whatsapp', 'telegram', 'signal-messenger', 'viber', 'youtube', 'facebook', 'x-twitter', 'linkedin', 'google'])

/** Font Awesome 6 icon: solid style by default, brand style for brand logos. */
export function Icon({
  name,
  size = 16,
  color = '#fff',
  style,
}: {
  name: string
  size?: number
  color?: string
  style?: StyleProp<TextStyle>
}) {
  return BRANDS.has(name) ? (
    <FontAwesome6 name={name} size={size} color={color} brand style={style} />
  ) : (
    <FontAwesome6 name={name} size={size} color={color} solid style={style} />
  )
}
