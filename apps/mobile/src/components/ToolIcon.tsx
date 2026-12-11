import { LinearGradient } from 'expo-linear-gradient'
import { alpha } from '@/theme'
import type { Tool } from '@/tools'
import { Icon } from './Icon'

/** The tool's icon on its brand gradient, as on the website's cards. */
export function ToolIcon({ tool, size = 56 }: { tool: Tool; size?: number }) {
  const g = tool.colors.gradient as [string, string, ...string[]]
  return (
    <LinearGradient
      colors={g}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
      style={{
        width: size,
        height: size,
        borderRadius: size * 0.32,
        alignItems: 'center',
        justifyContent: 'center',
        shadowColor: g[0],
        shadowOpacity: 0.45,
        shadowRadius: size * 0.3,
        shadowOffset: { width: 0, height: size * 0.12 },
        borderWidth: 1,
        borderColor: alpha('#ffffff', 0.12),
      }}
    >
      <Icon name={tool.icon} size={size * 0.44} color="#fff" />
    </LinearGradient>
  )
}
