import { CATEGORIES as CATEGORY_INFO, TOOL_INFO, type CategoryId, type ToolId, type ToolInfo } from '@jgb/core/tools'
import type { IconType } from 'react-icons'
import {
  FaAlignLeft,
  FaSpellCheck,
  FaComments,
  FaCompressArrowsAlt,
  FaEye,
  FaGlobe,
  FaImage,
  FaKey,
  FaMapMarkerAlt,
  FaPhotoVideo,
  FaQrcode,
  FaShieldAlt,
} from 'react-icons/fa'

export type { CategoryId } from '@jgb/core/tools'

/**
 * The web app's tool registry: the shared registry (@jgb/core/tools — names, SEO copy, category,
 * colors) plus web presentation (icon and Tailwind classes). The homepage, sitemap, admin and SEO are
 * built from this list.
 *
 * Class strings are written out in full so Tailwind can detect them.
 */
type WebStyle = {
  icon: IconType
  iconBg: string
  cardHover: string
  glow: string
  badge: string
  /** Tool page theme: background tint and accent text (labels, headings). */
  theme: { pageVia: string; accent: string }
}

export type Tool = ToolInfo & WebStyle

const CATEGORY_ICONS: Record<CategoryId, IconType> = { messaging: FaComments, web: FaGlobe, media: FaImage, security: FaShieldAlt }

/** Tool categories for the homepage filter, in display order. */
export const CATEGORIES = CATEGORY_INFO.map((c) => ({ ...c, icon: CATEGORY_ICONS[c.id] }))

const WEB: Record<ToolId, WebStyle> = {
  text: {
    icon: FaComments,
    iconBg: 'bg-linear-to-br from-purple-500 via-pink-500 to-orange-500 shadow-purple-900/40 animate-gradient bg-size-[200%_auto]',
    cardHover: 'hover:border-purple-500/50 hover:shadow-[0_0_50px_rgba(168,85,247,0.15)]',
    glow: 'bg-purple-500/20',
    badge: 'bg-purple-500/10 border-purple-500/20 text-purple-400 group-hover:bg-purple-500 group-hover:border-purple-500',
    theme: { pageVia: 'via-purple-950/40', accent: 'text-purple-300' },
  },
  'is-it-down': {
    icon: FaGlobe,
    iconBg: 'bg-linear-to-br from-cyan-500 to-blue-600 shadow-cyan-900/40',
    cardHover: 'hover:border-cyan-500/50 hover:shadow-[0_0_50px_rgba(6,182,212,0.15)]',
    glow: 'bg-cyan-500/20',
    badge: 'bg-cyan-500/10 border-cyan-500/20 text-cyan-400 group-hover:bg-cyan-500 group-hover:border-cyan-500',
    theme: { pageVia: 'via-blue-950/40', accent: 'text-cyan-300' },
  },
  qr: {
    icon: FaQrcode,
    iconBg: 'bg-linear-to-br from-violet-500 to-indigo-600 shadow-violet-900/40',
    cardHover: 'hover:border-violet-500/50 hover:shadow-[0_0_50px_rgba(139,92,246,0.15)]',
    glow: 'bg-violet-500/20',
    badge: 'bg-violet-500/10 border-violet-500/20 text-violet-300 group-hover:bg-violet-500 group-hover:border-violet-500',
    theme: { pageVia: 'via-violet-950/40', accent: 'text-violet-300' },
  },
  youtube: {
    icon: FaPhotoVideo,
    iconBg: 'bg-linear-to-br from-red-500 to-rose-700 shadow-red-900/40',
    cardHover: 'hover:border-red-500/50 hover:shadow-[0_0_50px_rgba(239,68,68,0.15)]',
    glow: 'bg-red-500/20',
    badge: 'bg-red-500/10 border-red-500/20 text-red-300 group-hover:bg-red-500 group-hover:border-red-500',
    theme: { pageVia: 'via-red-950/30', accent: 'text-red-300' },
  },
  password: {
    icon: FaKey,
    iconBg: 'bg-linear-to-br from-emerald-500 to-green-700 shadow-emerald-900/40',
    cardHover: 'hover:border-emerald-500/50 hover:shadow-[0_0_50px_rgba(16,185,129,0.15)]',
    glow: 'bg-emerald-500/20',
    badge: 'bg-emerald-500/10 border-emerald-500/20 text-emerald-300 group-hover:bg-emerald-500 group-hover:border-emerald-500',
    theme: { pageVia: 'via-emerald-950/30', accent: 'text-emerald-300' },
  },
  ip: {
    icon: FaMapMarkerAlt,
    iconBg: 'bg-linear-to-br from-blue-500 to-indigo-700 shadow-blue-900/40',
    cardHover: 'hover:border-blue-500/50 hover:shadow-[0_0_50px_rgba(59,130,246,0.15)]',
    glow: 'bg-blue-500/20',
    badge: 'bg-blue-500/10 border-blue-500/20 text-sky-300 group-hover:bg-blue-500 group-hover:border-blue-500',
    theme: { pageVia: 'via-indigo-950/40', accent: 'text-sky-300' },
  },
  image: {
    icon: FaCompressArrowsAlt,
    iconBg: 'bg-linear-to-br from-pink-500 to-fuchsia-700 shadow-pink-900/40',
    cardHover: 'hover:border-pink-500/50 hover:shadow-[0_0_50px_rgba(236,72,153,0.15)]',
    glow: 'bg-pink-500/20',
    badge: 'bg-pink-500/10 border-pink-500/20 text-pink-300 group-hover:bg-pink-500 group-hover:border-pink-500',
    theme: { pageVia: 'via-fuchsia-950/30', accent: 'text-pink-300' },
  },
  'link-preview': {
    icon: FaEye,
    iconBg: 'bg-linear-to-br from-amber-500 to-orange-600 shadow-amber-900/40',
    cardHover: 'hover:border-amber-500/50 hover:shadow-[0_0_50px_rgba(245,158,11,0.15)]',
    glow: 'bg-amber-500/20',
    badge: 'bg-amber-500/10 border-amber-500/20 text-amber-300 group-hover:bg-amber-500 group-hover:border-amber-500',
    theme: { pageVia: 'via-amber-950/30', accent: 'text-amber-300' },
  },
  'word-counter': {
    icon: FaAlignLeft,
    iconBg: 'bg-linear-to-br from-lime-400 to-lime-800 shadow-lime-900/40',
    cardHover: 'hover:border-lime-500/50 hover:shadow-[0_0_50px_rgba(132,204,22,0.15)]',
    glow: 'bg-lime-500/20',
    badge: 'bg-lime-500/10 border-lime-500/20 text-lime-300 group-hover:bg-lime-500 group-hover:border-lime-500',
    theme: { pageVia: 'via-lime-950/30', accent: 'text-lime-300' },
  },
  proofreader: {
    icon: FaSpellCheck,
    iconBg: 'bg-linear-to-br from-teal-400 to-teal-700 shadow-teal-900/40',
    cardHover: 'hover:border-teal-500/50 hover:shadow-[0_0_50px_rgba(20,184,166,0.15)]',
    glow: 'bg-teal-500/20',
    badge: 'bg-teal-500/10 border-teal-500/20 text-teal-300 group-hover:bg-teal-500 group-hover:border-teal-500',
    theme: { pageVia: 'via-teal-950/30', accent: 'text-teal-300' },
  },
}

export const TOOLS: Tool[] = TOOL_INFO.map((t) => ({ ...t, ...WEB[t.id] }))

export const toolBySlug = (slug: string) => TOOLS.find((t) => t.slug === slug)
export const toolById = (id: Tool['id']) => TOOLS.find((t) => t.id === id)!
