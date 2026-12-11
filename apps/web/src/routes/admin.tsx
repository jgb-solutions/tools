import { createFileRoute, Link, Outlet, redirect, useRouter } from '@tanstack/react-router'
import { useState } from 'react'
import { FaBars, FaExternalLinkAlt, FaSignOutAlt, FaTimes } from 'react-icons/fa'
import { AdminNav } from '@/components/admin/nav'
import { Logo } from '@/components/Logo'
import { adminLogout, getAdminStatus } from '@/server/admin.functions'

/**
 * Layout + guard for everything under /admin. The guard only decides what to render — every admin
 * server function independently re-checks the session via the `adminOnly` middleware.
 */
export const Route = createFileRoute('/admin')({
  head: () => ({ meta: [{ title: 'Admin | Tools' }, { name: 'robots', content: 'noindex, nofollow' }] }),
  beforeLoad: async () => {
    const status = await getAdminStatus()
    if (!status.user) throw redirect({ to: '/admin/login' })
    return { adminUser: status.user }
  },
  component: AdminLayout,
})

function AdminLayout() {
  const { adminUser } = Route.useRouteContext()
  const router = useRouter()
  const [menuOpen, setMenuOpen] = useState(false)

  const signOut = async () => {
    await adminLogout()
    await router.invalidate()
    await router.navigate({ to: '/admin/login' })
  }

  const sidebar = (
    <>
      <AdminNav onNavigate={() => setMenuOpen(false)} />
      <div className="mt-auto space-y-1 border-t border-white/10 pt-4">
        <Link to="/" className="flex items-center gap-2 rounded-lg px-3 py-2 text-sm text-slate-300 hover:bg-white/10 hover:text-white">
          <FaExternalLinkAlt className="text-xs" /> View site
        </Link>
        <button
          type="button"
          onClick={signOut}
          className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-sm text-slate-300 hover:bg-white/10 hover:text-white"
        >
          <FaSignOutAlt className="text-xs" /> Sign out <span className="ml-auto text-xs text-slate-400">{adminUser}</span>
        </button>
      </div>
    </>
  )

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 md:flex">
      {/* Desktop sidebar */}
      <aside className="hidden md:flex w-64 shrink-0 flex-col gap-6 border-r border-white/10 bg-slate-900/60 p-4 sticky top-0 h-screen overflow-y-auto">
        <Link to="/admin" aria-label="Tools admin" className="flex items-center gap-2.5 px-3 text-base font-medium text-slate-400">
          <Logo className="h-5 w-auto" /> Admin
        </Link>
        {sidebar}
      </aside>

      {/* Mobile top bar */}
      <header className="md:hidden flex items-center justify-between border-b border-white/10 bg-slate-900 px-4 py-3 sticky top-0 z-20">
        <Link to="/admin" aria-label="Tools admin" className="flex items-center gap-2.5 font-medium text-slate-400">
          <Logo className="h-5 w-auto" /> Admin
        </Link>
        <button
          type="button"
          aria-label={menuOpen ? 'Close menu' : 'Open menu'}
          aria-expanded={menuOpen}
          onClick={() => setMenuOpen((v) => !v)}
          className="p-2 text-slate-200"
        >
          {menuOpen ? <FaTimes /> : <FaBars />}
        </button>
      </header>
      {menuOpen && <div className="md:hidden flex flex-col gap-4 border-b border-white/10 bg-slate-900 p-4">{sidebar}</div>}

      <main className="flex-1 min-w-0 p-4 md:p-8">
        <div className="mx-auto max-w-6xl">
          <Outlet />
        </div>
      </main>
    </div>
  )
}
