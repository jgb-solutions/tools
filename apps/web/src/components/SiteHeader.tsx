import { Link, useNavigate, useRouterState } from '@tanstack/react-router'
import { useEffect, useRef, useState } from 'react'
import { FaArrowRight, FaBars, FaBookOpen, FaSearch, FaThLarge, FaTimes } from 'react-icons/fa'
import { filterTools } from '@jgb/core/tool-filter'
import { SITE } from '@/site'
import type { CategoryId } from '@/tools'
import { useT } from '@/lib/i18n'
import { useLocalTools } from '@/lib/local-tools'
import { LanguageMenu } from './LanguageMenu'
import { Logo } from './Logo'
import { needsFullLoad } from '@/lib/full-load'

/**
 * The top bar of the persistent shell (with SideNav): menu button on phones and tablets, the logo,
 * one "Search tools" box, and the links to the guides and to every tool.
 *
 * The search box is the same everywhere. On the home page it filters the tool grid in place (the
 * query lives in the URL, `/?q=`); on other pages it lists the matching tools to jump to.
 */
export function SiteHeader({ onMenu }: { onMenu: () => void }) {
  const t = useT()
  return (
    <header className="sticky top-0 z-50 h-14 w-full border-b border-white/10 bg-slate-950/85 backdrop-blur-xl">
      <div className="flex h-full items-center gap-2 px-3 md:gap-4 md:px-4">
        <button
          type="button"
          onClick={onMenu}
          aria-label={t('site.header.openMenu')}
          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-slate-200 hover:bg-white/10 xl:hidden"
        >
          <FaBars aria-hidden="true" />
        </button>
        <Link to="/" aria-label={t('site.header.home', { name: SITE.name })} className="shrink-0 transition-opacity hover:opacity-80">
          <Logo className="h-5 w-auto md:h-6" />
        </Link>
        <ToolSearch />
        <nav aria-label={t('site.header.siteNav')} className="flex shrink-0 items-center gap-1">
          <Link
            to="/guides"
            className="hidden h-10 items-center gap-2 rounded-full px-3 text-sm font-medium text-slate-200 hover:bg-white/10 hover:text-white md:inline-flex"
            activeProps={{ 'aria-current': 'page', className: 'text-white bg-white/10' }}
          >
            <FaBookOpen className="text-xs text-amber-300" aria-hidden="true" /> {t('site.header.guides')}
          </Link>
          <Link
            to="/"
            aria-label={t('site.header.allTools')}
            className="inline-flex h-10 items-center gap-2 rounded-full px-3 text-sm font-medium text-slate-200 hover:bg-white/10 hover:text-white"
            activeOptions={{ exact: true, includeSearch: false }}
            activeProps={{ 'aria-current': 'page', className: 'text-white bg-white/10' }}
          >
            <FaThLarge className="text-xs text-sky-300" aria-hidden="true" />
            <span className="hidden lg:inline">{t('site.header.allTools')}</span>
          </Link>
          <LanguageMenu />
        </nav>
      </div>
    </header>
  )
}

/** Home page search params, as src/routes/index.tsx validates them. */
type HomeSearch = { category?: CategoryId; q?: string }

function ToolSearch() {
  const t = useT()
  const tools = useLocalTools()
  const navigate = useNavigate()
  // Plain values only: a selector that returns a new object each time re-renders forever.
  const onHome = useRouterState({ select: (s) => s.location.pathname === '/' })
  const urlQuery = useRouterState({ select: (s) => (s.location.pathname === '/' ? ((s.location.search as HomeSearch).q ?? '') : '') })
  const [query, setQuery] = useState(urlQuery)
  const [open, setOpen] = useState(false)
  const box = useRef<HTMLInputElement>(null)

  // Follow the URL when it changes from elsewhere (a chip, "Show all tools", Back): adjusted while
  // rendering, React's pattern for state that follows a prop.
  const [seenUrlQuery, setSeenUrlQuery] = useState(urlQuery)
  if (urlQuery !== seenUrlQuery) {
    setSeenUrlQuery(urlQuery)
    setQuery(urlQuery)
  }

  // "/" jumps to the search box from anywhere on the page.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const target = e.target
      if (e.key !== '/' || e.metaKey || e.ctrlKey) return
      if (target instanceof HTMLElement && target.closest('input, textarea, select, [contenteditable="true"]')) return
      e.preventDefault()
      box.current?.focus()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  const update = (value: string) => {
    setQuery(value)
    setOpen(true)
    if (onHome) {
      // The box updates instantly; the URL follows (replace, so typing doesn't fill the history).
      void navigate({
        to: '/',
        search: (prev: HomeSearch) => ({ category: prev.category, q: value.trim() ? value : undefined }),
        replace: true,
        resetScroll: false,
      })
    }
  }

  const matches = onHome || !query.trim() ? [] : filterTools(tools, { q: query })
  const showList = open && matches.length > 0

  return (
    <div role="search" aria-label={t('site.header.findTool')} className="relative mx-auto min-w-0 flex-1 md:max-w-xl">
      <FaSearch className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-sm text-slate-400" aria-hidden="true" />
      <input
        ref={box}
        type="search"
        value={query}
        onChange={(e) => update(e.target.value)}
        onFocus={() => setOpen(true)}
        onBlur={() => setOpen(false)}
        onKeyDown={(e) => {
          if (e.key === 'Escape' && query) {
            e.preventDefault()
            update('')
          } else if (e.key === 'Enter' && !onHome && matches[0]) {
            e.preventDefault()
            void navigate({ to: matches[0].path })
          }
        }}
        placeholder={t('home.searchTools')}
        aria-label={t('home.searchTools')}
        aria-keyshortcuts="/"
        aria-controls={showList ? 'tool-search-results' : undefined}
        autoComplete="off"
        spellCheck={false}
        className="h-10 w-full rounded-full border border-white/10 bg-white/6 pl-10 pr-10 text-sm text-white placeholder:text-slate-400 focus:border-amber-400/70 focus:bg-slate-900 focus:outline-none focus:ring-2 focus:ring-amber-400/20 [&::-webkit-search-cancel-button]:hidden"
      />
      {query && (
        <button
          type="button"
          onClick={() => {
            update('')
            box.current?.focus()
          }}
          aria-label={t('site.header.clearSearch')}
          className="absolute right-1.5 top-1/2 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-full text-slate-300 hover:bg-white/10 hover:text-white"
        >
          <FaTimes className="text-xs" aria-hidden="true" />
        </button>
      )}
      {showList && (
        <ul
          id="tool-search-results"
          aria-label={t('site.header.matchingTools')}
          className="absolute inset-x-0 top-12 overflow-hidden rounded-2xl border border-white/10 bg-slate-900 p-1.5 shadow-2xl shadow-black/50"
        >
          {matches.map((tool) => (
            <li key={tool.id}>
              {/* onMouseDown: navigate before the box's blur closes the list. */}
              <Link
                to={tool.path}
                reloadDocument={needsFullLoad(tool.path)}
                onMouseDown={(e) => e.preventDefault()}
                className="group flex items-center gap-3 rounded-xl px-2.5 py-2 text-sm text-slate-100 hover:bg-white/8"
              >
                <span className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${tool.iconBg}`}>
                  <tool.icon className="text-sm text-white" aria-hidden="true" />
                </span>
                <span className="min-w-0 flex-1 truncate font-medium">{tool.name}</span>
                <FaArrowRight className="text-xs text-slate-500 group-hover:text-white" aria-hidden="true" />
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
