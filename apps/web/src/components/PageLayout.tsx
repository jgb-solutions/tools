import { useCallback, useState } from 'react'
import { MenuDrawer, SideNav } from './SideNav'
import { SiteHeader } from './SiteHeader'

interface PageLayoutProps {
  children: React.ReactNode
  /** Background tint, from the page's tool theme. Kept faint: the shell stays ink, the tools bring the colour. */
  gradientFrom?: string
  gradientVia?: string
  gradientTo?: string
  /** Pages with little content (404, errors): the content column fills the height. */
  centered?: boolean
}

/**
 * The persistent shell every public page shares, like our other sites: the top bar (logo,
 * tool search, guides, all tools), the sidebar with every tool on wide screens (a drawer below
 * 1280 px), and the page beside it. Pages render their `<main>` and footer as children.
 */
export function PageLayout({
  children,
  gradientFrom = 'from-slate-950',
  gradientVia = 'via-slate-950',
  gradientTo = 'to-slate-950',
  centered = false,
}: PageLayoutProps) {
  const [menuOpen, setMenuOpen] = useState(false)
  const closeMenu = useCallback(() => setMenuOpen(false), [])

  return (
    <div
      className={`min-h-screen w-full bg-linear-to-br ${gradientFrom} ${gradientVia} ${gradientTo} text-base-content font-sans antialiased`}
    >
      <SiteHeader onMenu={() => setMenuOpen(true)} />
      <MenuDrawer open={menuOpen} onClose={closeMenu} />
      <div className="flex">
        <SideNav />
        <div className={`flex min-h-[calc(100dvh-3.5rem)] min-w-0 flex-1 flex-col ${centered ? 'justify-between' : ''}`}>{children}</div>
      </div>
    </div>
  )
}
