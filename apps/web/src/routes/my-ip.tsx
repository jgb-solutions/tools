import { createFileRoute } from '@tanstack/react-router'
import { useEffect, useState } from 'react'
import { FaCheck, FaCopy, FaDesktop, FaGlobeAmericas, FaLock, FaRedo, FaUserSecret } from 'react-icons/fa'
import { Faq, FeatureGrid } from '@/components/tool/sections'
import { ToolPage } from '@/components/tool/ToolPage'
import { countryFlag, countryName } from '@jgb/core/geo-format'
import { track } from '@/lib/track'
import { describeUserAgent } from '@jgb/core/user-agent'
import type { MyIp } from '@jgb/core/api'
import { getMyIp } from '@/server/tools.functions'
import { useVisitorData } from '@/lib/use-visitor-data'
import { toolSeo } from '@/site'
import { toolById } from '@/tools'

export const Route = createFileRoute('/my-ip')({
  head: ({ match }) => toolSeo('ip', match.context.i18n.locale),
  component: MyIpPage,
})

type Device = { browser: string; os: string; language: string; timezone: string; screen: string }

function Row({ label, value, hint }: { label: string; value: string; hint?: string }) {
  return (
    <div className="flex items-baseline justify-between gap-4 border-b border-white/5 py-3 last:border-0">
      <dt className="text-sm text-slate-300">{label}</dt>
      <dd className="text-right text-sm font-semibold text-white">
        {value}
        {hint && <span className="block text-xs font-normal text-slate-400">{hint}</span>}
      </dd>
    </div>
  )
}

// The visitor's IP, loaded once the static page opens (it's different for everyone).
const loadIp = () => getMyIp()
const UNKNOWN: MyIp = { ip: null, version: null, local: false, country: null, region: null, city: null, timezone: null }

function MyIpPage() {
  const { data, reload } = useVisitorData(loadIp, UNKNOWN)
  const info = data ?? UNKNOWN
  const loading = data === undefined
  const theme = toolById('ip').theme
  const [copied, setCopied] = useState(false)
  const [refreshing, setRefreshing] = useState(false)
  const [device, setDevice] = useState<Device | null>(null)

  useEffect(() => {
    track('ip', 'lookup')
    // Browser details only exist on the client; read them after hydration.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setDevice({
      ...describeUserAgent(navigator.userAgent),
      language: navigator.language,
      timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
      screen: `${window.screen.width} × ${window.screen.height}`,
    })
  }, [])

  const copy = async () => {
    if (!info.ip) return
    try {
      await navigator.clipboard.writeText(info.ip)
      setCopied(true)
      setTimeout(() => setCopied(false), 1500)
      track('ip', 'copy')
    } catch {
      // Clipboard blocked: the address is still selectable.
    }
  }

  const refresh = async () => {
    setRefreshing(true)
    await reload()
    setRefreshing(false)
  }

  const place = [info.city, info.region && info.country ? info.region : null].filter(Boolean).join(', ')
  const zoneMismatch = device && info.timezone && device.timezone !== info.timezone

  return (
    <ToolPage tool="ip">
      <div className="mx-auto max-w-3xl">
        <section
          aria-label="Your IP address"
          className="rounded-3xl border border-white/15 bg-slate-900/90 p-6 text-center shadow-[0_0_60px_rgba(56,189,248,0.08)] md:p-7"
        >
          <p className={`text-xs font-bold uppercase tracking-widest ${theme.accent}`}>
            Your public IP address{info.version ? ` · IPv${info.version}` : ''}
          </p>
          <output
            aria-label="IP address"
            className="mt-3 block break-all font-mono text-3xl font-black tracking-tight text-white select-all md:text-5xl"
          >
            {loading ? '…' : (info.ip ?? 'Unavailable')}
          </output>
          {info.local && (
            <p className="mt-3 text-sm text-amber-300">
              This is a local network address — you're probably running the site on your own machine.
            </p>
          )}
          <div className="mt-6 flex justify-center gap-2">
            <button
              type="button"
              onClick={copy}
              disabled={!info.ip}
              className="btn border-0 bg-linear-to-r from-sky-600 to-indigo-700 text-white hover:from-sky-500 hover:to-indigo-600"
            >
              {copied ? <FaCheck aria-hidden="true" /> : <FaCopy aria-hidden="true" />} {copied ? 'Copied!' : 'Copy IP'}
            </button>
            <button
              type="button"
              onClick={refresh}
              disabled={refreshing}
              className="btn border border-white/15 bg-transparent text-white hover:bg-white/10"
            >
              <FaRedo className={refreshing ? 'animate-spin' : ''} aria-hidden="true" /> Refresh
            </button>
          </div>
        </section>

        <div className="mt-6 grid gap-6 md:grid-cols-2">
          <section aria-labelledby="ip-location" className="rounded-3xl border border-white/10 bg-slate-900/70 p-6">
            <h2 id="ip-location" className="mb-2 flex items-center gap-2 text-sm font-bold uppercase tracking-widest text-slate-200">
              <FaGlobeAmericas className={theme.accent} aria-hidden="true" /> Approximate location
            </h2>
            <dl>
              <Row
                label="Country"
                value={loading ? '…' : info.country ? `${countryFlag(info.country)} ${countryName(info.country)}` : 'Unknown'}
              />
              <Row label="City / region" value={loading ? '…' : place || 'Unknown'} />
              <Row label="Time zone" value={loading ? '…' : (info.timezone ?? 'Unknown')} />
            </dl>
            <p className="mt-3 text-xs text-slate-400">
              Based on your IP address, so it may point to your internet provider rather than your street.
            </p>
          </section>

          <section aria-labelledby="ip-device" className="rounded-3xl border border-white/10 bg-slate-900/70 p-6">
            <h2 id="ip-device" className="mb-2 flex items-center gap-2 text-sm font-bold uppercase tracking-widest text-slate-200">
              <FaDesktop className={theme.accent} aria-hidden="true" /> Your browser
            </h2>
            <dl>
              <Row label="Browser" value={device?.browser ?? '…'} />
              <Row label="System" value={device?.os ?? '…'} />
              <Row label="Language" value={device?.language ?? '…'} />
              <Row
                label="Device time zone"
                value={device?.timezone ?? '…'}
                hint={zoneMismatch ? 'Differs from your IP’s — a VPN or proxy?' : undefined}
              />
              <Row label="Screen" value={device?.screen ?? '…'} />
            </dl>
          </section>
        </div>

        <p className="mt-6 flex items-center justify-center gap-2 text-xs font-medium text-slate-300">
          <FaLock className="text-sky-400" aria-hidden="true" /> Shown only to you — we don't store your IP address
        </p>

        <FeatureGrid
          accent={theme.accent}
          items={[
            { icon: FaGlobeAmericas, label: 'Instant', desc: 'IPv4 or IPv6, no clicks' },
            { icon: FaUserSecret, label: 'Private', desc: 'Nothing is logged' },
            { icon: FaDesktop, label: 'Device info', desc: 'Browser, system, time zone' },
          ]}
        />
      </div>

      <Faq
        accent={theme.accent}
        items={[
          {
            q: 'What is an IP address?',
            a: 'It’s the address the internet uses to send data back to you. It usually belongs to your internet provider or mobile network and can change from time to time, especially on phones.',
          },
          {
            q: 'Why is the location wrong?',
            a: 'IP locations are estimates. They often show your provider’s nearest hub rather than your town, and a VPN, proxy or iCloud Private Relay will show the location of that service instead.',
          },
          {
            q: 'IPv4 or IPv6?',
            a: 'IPv4 addresses look like 203.0.113.7; IPv6 ones are longer, like 2001:db8::1. Many connections have both — we show the one your browser used to reach us.',
          },
          {
            q: 'Do you keep my IP?',
            a: 'No. It’s read from your request, shown back to you and forgotten. We only count that the tool was used, with an approximate country and region, and no IP.',
          },
        ]}
      />
    </ToolPage>
  )
}
