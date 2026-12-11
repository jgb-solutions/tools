import type { Messages } from '@jgb/core/i18n'
import { CATEGORIES, TOOL_INFO, type CategoryId, type ToolId, type ToolInfo } from '@jgb/core/tools'
import type { Translator } from '@jgb-solutions/kit/i18n'
import { useMemo } from 'react'
import { useT } from '@/lib/i18n'

/**
 * The mobile registry: the shared one (@jgb/core/tools) plus an icon per tool. Screens live at the
 * same paths as the website (/text, /qr, …), so links and guides match on both.
 */
export type Tool = ToolInfo & { icon: string }

const ICONS: Record<ToolId, string> = {
  text: 'comments',
  'is-it-down': 'globe',
  qr: 'qrcode',
  youtube: 'youtube',
  password: 'key',
  ip: 'location-dot',
  image: 'down-left-and-up-right-to-center',
  'link-preview': 'eye',
  'word-counter': 'align-left',
  proofreader: 'spell-check',
}

export const CATEGORY_ICONS: Record<CategoryId, string> = { messaging: 'comments', web: 'globe', media: 'image', security: 'shield-halved' }

export { CATEGORIES }

export const TOOLS: Tool[] = TOOL_INFO.filter((t) => t.inApp !== false).map((t) => ({ ...t, icon: ICONS[t.id] }))

export const toolById = (id: ToolId) => TOOLS.find((t) => t.id === id)!

/** A tool with its name and description in the app's language (the rest of the registry stays as is). */
export const localTool = (tool: Tool, t: Translator<Messages>): Tool => ({
  ...tool,
  name: t(`tools.${tool.id}.name`),
  description: t(`tools.${tool.id}.description`),
})

/** Every tool, named in the app's language. */
export function useTools(): Tool[] {
  const t = useT()
  return useMemo(() => TOOLS.map((tool) => localTool(tool, t)), [t])
}

/** One tool, named in the app's language. */
export function useTool(id: ToolId): Tool {
  const t = useT()
  return useMemo(() => localTool(toolById(id), t), [id, t])
}
