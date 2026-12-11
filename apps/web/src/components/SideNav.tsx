import { Link, useRouterState } from '@tanstack/react-router'
import { useEffect } from 'react'
import { FaBookOpen, FaThLarge, FaTimes } from 'react-icons/fa'
import { SITE } from '@/site'
import type { CategoryId } from '@/tools'
import { useT } from '@/lib/i18n'
import { useLocalCategories, useLocalTools } from '@/lib/local-tools'
import { Logo } from './Logo'
import { needsFullLoad } from '@/lib/full-load'

/*
 * The side of the persistent shell, like our other sites: every tool one click away.
 *   - 1280 px and wider: a sidebar that stays open next to the page.
 *   - narrower: nothing at the side; the top bar's menu button opens the same list as a drawer.
 */

/** Each category's accent, so the list reads at a glance (the tools keep their own colours). */
const CATEGORY_TINT: Record<CategoryId, string> = {
  messaging: 'text-fuchsia-300',
  web: 'text-cyan-300',
  media: 'text-rose-300',
  security: 'text-emerald-300',
}

const MORE = [
  { to: '/privacy', label: 'privacy' },
  { to: '/terms', label: 'terms' },
  { to: '/contact', label: 'contact' },
] as const

// The JGB orange marks where you are.
const row = 'relative flex h-9 items-center gap-3 rounded-lg px-2.5 text-sm text-slate-200 hover:bg-white/8 hover:text-white'
const current = {
  'aria-current': 'page' as const,
  className:
    'bg-white/10 font-semibold text-white before:absolute before:left-0 before:top-2 before:bottom-2 before:w-0.5 before:rounded-full before:bg-[#F7961D]',
}

/** The list itself, shared by the sidebar and the drawer. `onNavigate` closes the drawer. */
function NavList({ onNavigate }: { onNavigate?: () => void }) {
  const t = useT()
  const tools = useLocalTools()
  const categories = useLocalCategories()
  // Plain values only: a selector that returns a new object each time re-renders forever.
  const onHome = useRouterState({ select: (s) => s.location.pathname === '/' })
  const category = useRouterState({
    select: (s) => (s.location.pathname === '/' ? (s.location.search as { category?: CategoryId }).category : undefined),
  })

  return (
    <nav aria-label={t('site.header.menu')} className="space-y-5 px-3 py-4">
      <ul className="space-y-0.5">
        <li>
          <Link
            to="/"
            onClick={onNavigate}
            className={row}
            {...(onHome && !category ? { 'aria-current': 'page', className: `${row} ${current.className}` } : {})}
          >
            <FaThLarge className="w-4 text-sky-300" aria-hidden="true" />
            {t('site.nav.home')}
          </Link>
        </li>
        {categories.map((c) => {
          const count = tools.filter((t) => t.category === c.id).length
          const active = onHome && category === c.id
          return (
            <li key={c.id}>
              <Link
                to="/"
                search={{ category: c.id }}
                onClick={onNavigate}
                className={active ? `${row} ${current.className}` : row}
                aria-current={active ? 'page' : undefined}
              >
                <c.icon className={`w-4 ${CATEGORY_TINT[c.id]}`} aria-hidden="true" />
                <span className="flex-1">{c.short}</span>
                <span className="text-xs tabular-nums text-slate-500">{count}</span>
              </Link>
            </li>
          )
        })}
      </ul>

      <div className="border-t border-white/8 pt-4">
        <h2 className="px-2.5 pb-1.5 text-xs font-semibold text-slate-400">{t('site.nav.tools')}</h2>
        <ul className="space-y-0.5">
          {tools.map((tool) => (
            <li key={tool.id}>
              <Link to={tool.path} reloadDocument={needsFullLoad(tool.path)} onClick={onNavigate} className={row} activeProps={current}>
                <span className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-md ${tool.iconBg}`}>
                  <tool.icon className="text-[11px] text-white" aria-hidden="true" />
                </span>
                <span className="truncate">{tool.name}</span>
              </Link>
            </li>
          ))}
        </ul>
      </div>

      <div className="border-t border-white/8 pt-4">
        <Link to="/guides" onClick={onNavigate} className={row} activeProps={current}>
          <FaBookOpen className="w-4 text-amber-300" aria-hidden="true" />
          {t('site.nav.guides')}
        </Link>
        <ul className="mt-3 flex flex-wrap gap-x-4 px-2.5 text-xs text-slate-400">
          {MORE.map((p) => (
            <li key={p.to}>
              <Link to={p.to} onClick={onNavigate} className="inline-block py-1.5 hover:text-white">
                {t(`site.nav.${p.label}`)}
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </nav>
  )
}

/** Always-open sidebar on wide screens. */
export function SideNav() {
  return (
    <aside className="sticky top-14 hidden h-[calc(100dvh-3.5rem)] w-64 shrink-0 overflow-y-auto border-r border-white/8 xl:block">
      <NavList />
    </aside>
  )
}

/** The same list as a drawer, opened from the top bar's menu button below 1280 px. */
export function MenuDrawer({ open, onClose }: { open: boolean; onClose: () => void }) {
  const t = useT()
  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, onClose])

  if (!open) return null
  return (
    <div className="fixed inset-0 z-60 xl:hidden">
      <button
        type="button"
        aria-label={t('site.header.closeMenu')}
        onClick={onClose}
        className="absolute inset-0 bg-black/60 backdrop-blur-sm"
      />
      <div
        role="dialog"
        aria-modal="true"
        aria-label={t('site.header.menu')}
        className="absolute inset-y-0 left-0 w-72 max-w-[85vw] overflow-y-auto border-r border-white/10 bg-slate-950 shadow-2xl"
      >
        <div className="flex h-14 items-center justify-between border-b border-white/8 px-4">
          <Link to="/" onClick={onClose} aria-label={t('site.header.home', { name: SITE.name })}>
            <Logo className="h-5 w-auto" />
          </Link>
          <button
            type="button"
            onClick={onClose}
            aria-label={t('site.header.closeMenu')}
            autoFocus
            className="flex h-9 w-9 items-center justify-center rounded-full text-slate-300 hover:bg-white/10"
          >
            <FaTimes aria-hidden="true" />
          </button>
        </div>
        <NavList onNavigate={onClose} />
      </div>
    </div>
  )
}
