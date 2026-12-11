import { createFileRoute, redirect, useRouter } from '@tanstack/react-router'
import { useState } from 'react'
import { FaLock } from 'react-icons/fa'
import { Logo } from '@/components/Logo'
import { adminLogin, getAdminStatus } from '@/server/admin.functions'

export const Route = createFileRoute('/admin_/login')({
  head: () => ({ meta: [{ title: 'Admin sign in | Tools' }, { name: 'robots', content: 'noindex, nofollow' }] }),
  beforeLoad: async () => {
    const status = await getAdminStatus()
    if (status.user) throw redirect({ to: '/admin' })
    return { unavailable: status.unavailable }
  },
  loader: ({ context }) => ({ unavailable: context.unavailable }),
  component: AdminLogin,
})

const UNAVAILABLE_MESSAGES = {
  'no-pepper': 'Admin is disabled: set ADMIN_PASSWORD_PEPPER (32+ characters) in the server environment, then restart.',
  'no-admin': 'No admin exists yet. Set ADMIN_USERNAME and ADMIN_PASSWORD in the server environment to create the first one, then restart.',
  'db-error': "Can't reach the database right now. Check DATABASE_URL and try again.",
} as const

function AdminLogin() {
  const { unavailable } = Route.useLoaderData()
  const router = useRouter()
  const [error, setError] = useState<string | null>(null)
  const [pending, setPending] = useState(false)

  const onSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    const form = new FormData(e.currentTarget)
    setPending(true)
    setError(null)
    try {
      const res = await adminLogin({ data: { username: String(form.get('username') ?? ''), password: String(form.get('password') ?? '') } })
      if (res.ok) {
        await router.invalidate()
        await router.navigate({ to: '/admin' })
      } else {
        setError(res.error)
      }
    } catch {
      setError('Something went wrong. Try again.')
    } finally {
      setPending(false)
    }
  }

  return (
    <div className="min-h-screen bg-slate-950 flex items-center justify-center px-4">
      <div className="w-full max-w-sm rounded-2xl border border-white/10 bg-slate-900 p-8 shadow-2xl">
        <Logo className="mb-6 h-7 w-auto" />
        <div className="mb-6 flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-white text-slate-950">
            <FaLock />
          </div>
          <div>
            <h1 className="text-lg font-bold text-white">Admin</h1>
            <p className="text-sm text-slate-300">Sign in to continue</p>
          </div>
        </div>

        {unavailable ? (
          <p className="rounded-xl border border-amber-400/30 bg-amber-500/10 p-4 text-sm text-amber-100">
            {UNAVAILABLE_MESSAGES[unavailable]}
          </p>
        ) : (
          <form onSubmit={onSubmit} className="space-y-4">
            <div className="space-y-1.5">
              <label htmlFor="username" className="text-sm font-medium text-slate-200">
                Username
              </label>
              <input
                id="username"
                name="username"
                autoComplete="username"
                required
                autoFocus
                className="input w-full bg-slate-950 border-white/15 text-white focus:border-white/40 focus:outline-none"
              />
            </div>
            <div className="space-y-1.5">
              <label htmlFor="password" className="text-sm font-medium text-slate-200">
                Password
              </label>
              <input
                id="password"
                name="password"
                type="password"
                autoComplete="current-password"
                required
                className="input w-full bg-slate-950 border-white/15 text-white focus:border-white/40 focus:outline-none"
              />
            </div>
            {error && (
              <p role="alert" className="text-sm font-medium text-rose-300">
                {error}
              </p>
            )}
            <button type="submit" disabled={pending} className="btn w-full bg-white text-slate-950 hover:bg-slate-200 border-0">
              {pending ? 'Signing in…' : 'Sign in'}
            </button>
          </form>
        )}
      </div>
    </div>
  )
}
