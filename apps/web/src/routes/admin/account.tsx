import { FaUserShield } from 'react-icons/fa'
import { LocalDateTime, TimeAgo } from '@/components/LocalTime'
import { createFileRoute, useRouter } from '@tanstack/react-router'
import { useState } from 'react'
import { Card, PageTitle } from '@/components/admin/ui'
import { PageSkeleton } from '@/components/admin/PageSkeleton'
import { MIN_PASSWORD_LENGTH } from '@/lib/password-policy'
import { changePassword, getAccountInfo, signOutOtherSessions } from '@/server/admin.functions'

export const Route = createFileRoute('/admin/account')({
  loader: () => getAccountInfo(),
  component: AccountPage,
  pendingComponent: PageSkeleton,
})

function PasswordField({
  id,
  label,
  autoComplete,
  value,
  onChange,
}: {
  id: string
  label: string
  autoComplete: string
  value: string
  onChange: (v: string) => void
}) {
  return (
    <div className="space-y-1.5">
      <label htmlFor={id} className="text-sm font-medium text-slate-200">
        {label}
      </label>
      <input
        id={id}
        type="password"
        autoComplete={autoComplete}
        required
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="input w-full bg-slate-950 border-white/15 text-white focus:border-white/40 focus:outline-none"
      />
    </div>
  )
}

function ChangePasswordForm() {
  const router = useRouter()
  const [current, setCurrent] = useState('')
  const [next, setNext] = useState('')
  const [confirm, setConfirm] = useState('')
  const [pending, setPending] = useState(false)
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null)

  const mismatch = confirm.length > 0 && next !== confirm
  const tooShort = next.length > 0 && next.length < MIN_PASSWORD_LENGTH

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (mismatch || tooShort) return
    setPending(true)
    setMessage(null)
    try {
      const res = await changePassword({ data: { currentPassword: current, newPassword: next } })
      if (res.ok) {
        setCurrent('')
        setNext('')
        setConfirm('')
        setMessage({
          ok: true,
          text: `Password updated.${res.signedOut ? ` Signed out ${res.signedOut} other ${res.signedOut === 1 ? 'session' : 'sessions'}.` : ''}`,
        })
        await router.invalidate()
      } else {
        setMessage({ ok: false, text: res.error })
      }
    } catch {
      setMessage({ ok: false, text: 'Something went wrong. Try again.' })
    } finally {
      setPending(false)
    }
  }

  return (
    <form onSubmit={onSubmit} className="space-y-4 max-w-md">
      <PasswordField id="current-password" label="Current password" autoComplete="current-password" value={current} onChange={setCurrent} />
      <PasswordField id="new-password" label="New password" autoComplete="new-password" value={next} onChange={setNext} />
      <PasswordField id="confirm-password" label="Confirm new password" autoComplete="new-password" value={confirm} onChange={setConfirm} />
      <ul className="text-xs space-y-1">
        <li className={tooShort ? 'text-rose-300' : 'text-slate-400'}>
          At least {MIN_PASSWORD_LENGTH} characters — a passphrase works well.
        </li>
        {mismatch && <li className="text-rose-300">The new passwords don't match.</li>}
      </ul>
      {message && (
        <p role={message.ok ? 'status' : 'alert'} className={`text-sm font-medium ${message.ok ? 'text-emerald-300' : 'text-rose-300'}`}>
          {message.text}
        </p>
      )}
      <button type="submit" disabled={pending || mismatch || tooShort} className="btn bg-white text-slate-950 hover:bg-slate-200 border-0">
        {pending ? 'Updating…' : 'Update password'}
      </button>
    </form>
  )
}

function AccountPage() {
  const info = Route.useLoaderData()
  const router = useRouter()
  const [busy, setBusy] = useState(false)

  const signOutOthers = async () => {
    setBusy(true)
    try {
      await signOutOtherSessions()
      await router.invalidate()
    } finally {
      setBusy(false)
    }
  }

  return (
    <>
      <PageTitle icon={FaUserShield} title="Account" subtitle={`Signed in as ${info.username}`} />

      {info.envBootstrapSet && (
        <div className="mb-4 rounded-2xl border border-amber-400/30 bg-amber-500/10 p-4 text-sm text-amber-100">
          <strong className="font-semibold">ADMIN_PASSWORD is still set in the environment.</strong> It was only needed to create the first
          admin and is now ignored — remove <code className="font-mono">ADMIN_USERNAME</code> and{' '}
          <code className="font-mono">ADMIN_PASSWORD</code> from <code className="font-mono">.env</code> and the Worker's secrets (
          <code className="font-mono">wrangler secret delete ADMIN_PASSWORD</code>) so the password doesn't sit in plain text.
        </div>
      )}

      <div className="grid lg:grid-cols-[2fr_1fr] gap-4">
        <Card title="Change password">
          <ChangePasswordForm />
        </Card>

        <div className="space-y-4">
          <Card title="Details">
            <dl className="space-y-3 text-sm">
              <div className="flex justify-between gap-4">
                <dt className="text-slate-300">Password changed</dt>
                <dd className="text-slate-100">
                  <TimeAgo iso={info.passwordChangedAt} />
                </dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-slate-300">Last sign-in</dt>
                <dd className="text-slate-100">
                  <TimeAgo iso={info.lastLoginAt} />
                </dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-slate-300">Admin since</dt>
                <dd className="text-slate-100">
                  <LocalDateTime iso={info.createdAt} dateOnly />
                </dd>
              </div>
            </dl>
          </Card>
          <Card title="Sessions">
            <p className="text-sm text-slate-200">
              {info.otherSessions === 0
                ? 'This is your only active session.'
                : `${info.otherSessions} other active ${info.otherSessions === 1 ? 'session' : 'sessions'}.`}
            </p>
            {info.otherSessions > 0 && (
              <button
                type="button"
                onClick={signOutOthers}
                disabled={busy}
                className="btn btn-sm mt-3 border border-white/15 bg-transparent text-slate-100 hover:bg-white/10"
              >
                {busy ? 'Signing out…' : 'Sign out other sessions'}
              </button>
            )}
          </Card>
        </div>
      </div>
    </>
  )
}
