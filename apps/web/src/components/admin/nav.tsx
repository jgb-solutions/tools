import { Link, useRouterState } from '@tanstack/react-router'
import { useState } from 'react'
import type { IconType } from 'react-icons'
import { FaChartPie, FaChevronDown, FaCog, FaGlobeAmericas, FaToolbox, FaUserShield } from 'react-icons/fa'
import { TOOLS, type Tool } from '@/tools'
import { toolPages } from './tool-pages'
import { ToolPageLink } from './ToolPageLink'

/**
 * Admin sidebar. The Tools dropdown is built from the public tool registry + `toolPages`, so a new
 * tool (or a new admin page for a tool) shows up here automatically. Tools with one page are a
 * plain link; tools with several pages collapse on their own.
 */
type TopItem = { to: '/admin' | '/admin/locations' | '/admin/system' | '/admin/account'; label: string; icon: IconType; exact?: boolean }

const TOP: TopItem[] = [
  { to: '/admin', label: 'Overview', icon: FaChartPie, exact: true },
  { to: '/admin/locations', label: 'Locations', icon: FaGlobeAmericas },
]
const BOTTOM: TopItem[] = [
  { to: '/admin/system', label: 'System', icon: FaCog },
  { to: '/admin/account', label: 'Account', icon: FaUserShield },
]

const linkClass =
  'flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium text-slate-200 hover:bg-white/10 hover:text-white transition-colors'
const activeClass = '!bg-white/10 !text-white'

function TopLink({ item, onNavigate }: { item: TopItem; onNavigate?: () => void }) {
  return (
    <Link
      to={item.to}
      onClick={onNavigate}
      activeOptions={{ exact: item.exact ?? false, includeSearch: false }}
      className={linkClass}
      activeProps={{ className: activeClass }}
    >
      <item.icon className="shrink-0 text-sm text-slate-400" aria-hidden="true" />
      {item.label}
    </Link>
  )
}

function ToolGroup({ tool, pathname, onNavigate }: { tool: Tool; pathname: string; onNavigate?: () => void }) {
  const pages = toolPages(tool)
  const base = `/admin/tools/${tool.slug}`
  const containsActive = pathname === base || pathname.startsWith(`${base}/`)
  const [open, setOpen] = useState(false)

  if (pages.length === 1) {
    return (
      <ToolPageLink slug={tool.slug} segment={pages[0].segment} onClick={onNavigate} className={linkClass} activeClassName={activeClass}>
        <tool.icon className="shrink-0 text-sm text-slate-400" aria-hidden="true" />
        <span className="truncate">{tool.name}</span>
      </ToolPageLink>
    )
  }

  const expanded = open || containsActive
  const id = `admin-tool-${tool.slug}`
  return (
    <div>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={expanded}
        aria-controls={id}
        className={`${linkClass} w-full ${containsActive ? 'text-white' : ''}`}
      >
        <tool.icon className="shrink-0 text-sm text-slate-400" aria-hidden="true" />
        <span className="truncate">{tool.name}</span>
        <FaChevronDown
          className={`ml-auto text-[10px] text-slate-400 transition-transform ${expanded ? '' : '-rotate-90'}`}
          aria-hidden="true"
        />
      </button>
      {expanded && (
        <div id={id} className="mt-0.5 space-y-0.5">
          {pages.map((p) => (
            <ToolPageLink
              key={p.segment}
              slug={tool.slug}
              segment={p.segment}
              onClick={onNavigate}
              className={`${linkClass} py-1.5 pl-9`}
              activeClassName={activeClass}
            >
              <p.icon className="shrink-0 text-xs text-slate-400" aria-hidden="true" />
              {p.label}
            </ToolPageLink>
          ))}
        </div>
      )}
    </div>
  )
}

export function AdminNav({ onNavigate }: { onNavigate?: () => void }) {
  const pathname = useRouterState({ select: (s) => s.location.pathname })
  const inTools = pathname.startsWith('/admin/tools')
  const [open, setOpen] = useState(true)
  const expanded = open || inTools

  return (
    <nav className="space-y-1" aria-label="Admin">
      {TOP.map((item) => (
        <TopLink key={item.to} item={item} onNavigate={onNavigate} />
      ))}

      <div className="pt-1">
        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          aria-expanded={expanded}
          aria-controls="admin-tools-menu"
          className={`${linkClass} w-full ${inTools ? 'text-white' : ''}`}
        >
          <FaToolbox className="shrink-0 text-sm text-slate-400" aria-hidden="true" />
          Tools
          <span className="ml-auto rounded-full bg-white/10 px-1.5 text-[11px] font-semibold tabular-nums text-slate-300">
            {TOOLS.length}
          </span>
          <FaChevronDown className={`text-[10px] text-slate-400 transition-transform ${expanded ? '' : '-rotate-90'}`} aria-hidden="true" />
        </button>
        {expanded && (
          <div id="admin-tools-menu" className="ml-5 mt-1 space-y-0.5 border-l border-white/10 pl-2">
            {TOOLS.map((t) => (
              <ToolGroup key={t.slug} tool={t} pathname={pathname} onNavigate={onNavigate} />
            ))}
          </div>
        )}
      </div>

      <div className="space-y-1 pt-1">
        {BOTTOM.map((item) => (
          <TopLink key={item.to} item={item} onNavigate={onNavigate} />
        ))}
      </div>
    </nav>
  )
}
