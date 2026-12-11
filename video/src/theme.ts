import { loadFont } from '@remotion/google-fonts/Inter'
import type { IconType } from 'react-icons'
import { FaComments, FaCompressArrowsAlt, FaEye, FaGlobe, FaKey, FaMapMarkerAlt, FaQrcode, FaYoutube } from 'react-icons/fa'
import { BRAND_COLORS } from '../../packages/core/src/brand'
import { TOOL_INFO, type ToolId } from '../../packages/core/src/tools'

/** Inter, the site's typeface (same as the share images). */
export const { fontFamily } = loadFont('normal', { weights: ['500', '700', '900'], subsets: ['latin'] })

export const COLORS = { ...BRAND_COLORS, text: '#f8fafc', muted: '#94a3b8' }

export const SITE_DOMAIN = 'tools.jgb.solutions'

/** Same icons as the website (apps/web/src/tools.ts). */
const ICONS: Record<ToolId, IconType> = {
  text: FaComments,
  'is-it-down': FaGlobe,
  qr: FaQrcode,
  youtube: FaYoutube,
  password: FaKey,
  ip: FaMapMarkerAlt,
  image: FaCompressArrowsAlt,
  'link-preview': FaEye,
}

export const TOOLS = TOOL_INFO.map((t) => ({ ...t, icon: ICONS[t.id] }))
export type VideoTool = (typeof TOOLS)[number]

export const gradientCss = (stops: string[], angle = 135) => `linear-gradient(${angle}deg, ${stops.join(', ')})`
