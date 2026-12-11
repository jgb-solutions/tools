import type { IconType } from 'react-icons'
import { FaChartBar, FaListUl, FaServer } from 'react-icons/fa'
import type { Tool } from '@/tools'

/**
 * Admin sub-pages per tool, served at /admin/tools/<slug>/<segment>. Every tool gets Usage; add
 * extra pages here (and a matching route under src/routes/admin/tools/$tool/). The sidebar and the
 * tool header tabs are both built from this list.
 */
export type ToolPage = { segment: 'usage' | 'lookups' | 'domains'; label: string; icon: IconType }

const USAGE: ToolPage = { segment: 'usage', label: 'Usage', icon: FaChartBar }

const EXTRA_PAGES: Partial<Record<Tool['id'], ToolPage[]>> = {
  'is-it-down': [
    { segment: 'lookups', label: 'Lookups', icon: FaListUl },
    { segment: 'domains', label: 'Domains', icon: FaServer },
  ],
}

export const toolPages = (tool: Tool): ToolPage[] => [USAGE, ...(EXTRA_PAGES[tool.id] ?? [])]

export const hasToolPage = (tool: Tool, segment: ToolPage['segment']) => toolPages(tool).some((p) => p.segment === segment)
