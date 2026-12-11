import { useState, type ReactNode } from 'react'
import { FaFacebook, FaGoogle, FaLinkedin, FaWhatsapp } from 'react-icons/fa'
import { FaXTwitter } from 'react-icons/fa6'
import type { IconType } from 'react-icons'
import type { PageMeta } from '@jgb/core/link-meta'

/**
 * Approximate mock-ups of how each app renders a shared link. They follow each app's layout and
 * fallbacks (e.g. X uses twitter:* tags first) but are not pixel-exact — apps change often.
 */
type Card = { title: string | null; description: string | null; image: string | null; domain: string; siteName: string | null; url: string }

function cardFrom(meta: PageMeta, finalUrl: string, prefer: 'og' | 'twitter' = 'og'): Card {
  const tw = prefer === 'twitter' ? meta.twitter : null
  return {
    title: tw?.title ?? meta.og.title ?? meta.title,
    description: tw?.description ?? meta.og.description ?? meta.description,
    image: tw?.image ?? meta.og.image,
    domain: new URL(meta.og.url ?? meta.canonical ?? finalUrl).hostname.replace(/^www\./, ''),
    siteName: meta.og.siteName,
    url: meta.canonical ?? finalUrl,
  }
}

/** Third-party image that hides itself if it fails to load. */
function Img({ src, className }: { src: string; className: string }) {
  const [failed, setFailed] = useState<string | null>(null)
  if (failed === src) return null
  return <img src={src} alt="" referrerPolicy="no-referrer" loading="lazy" onError={() => setFailed(src)} className={className} />
}

function Frame({ icon: Icon, name, color, children }: { icon: IconType; name: string; color: string; children: ReactNode }) {
  return (
    <figure className="min-w-0">
      <figcaption className="mb-2 flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-slate-200">
        <Icon className={color} aria-hidden="true" /> {name}
      </figcaption>
      {children}
    </figure>
  )
}

function WhatsApp({ c }: { c: Card }) {
  return (
    <div className="rounded-xl bg-[#005c4b] p-1 shadow-lg">
      <div className="overflow-hidden rounded-lg bg-[#025144]">
        {c.image && <Img src={c.image} className="aspect-[1.91/1] w-full object-cover" />}
        <div className="px-3 py-2">
          <p className="line-clamp-2 text-sm font-semibold text-white">{c.title ?? c.domain}</p>
          {c.description && <p className="mt-0.5 line-clamp-2 text-xs text-emerald-50/80">{c.description}</p>}
          <p className="mt-1 text-xs text-emerald-50/75">{c.domain}</p>
        </div>
      </div>
      <p className="px-2 py-1.5 text-sm text-sky-200 underline">{c.url}</p>
    </div>
  )
}

function Facebook({ c }: { c: Card }) {
  return (
    <div className="overflow-hidden rounded-lg border border-white/10 bg-[#242526]">
      {c.image && <Img src={c.image} className="aspect-[1.91/1] w-full object-cover" />}
      <div className="bg-[#3a3b3c] px-3 py-2.5">
        <p className="truncate text-xs uppercase text-[#b0b3b8]">{c.domain}</p>
        <p className="line-clamp-2 text-[15px] font-semibold leading-snug text-[#e4e6eb]">{c.title ?? c.domain}</p>
        {c.description && <p className="line-clamp-1 text-sm text-[#b0b3b8]">{c.description}</p>}
      </div>
    </div>
  )
}

function XCard({ c, large }: { c: Card; large: boolean }) {
  if (large && c.image) {
    return (
      <div>
        <div className="relative overflow-hidden rounded-2xl border border-[#2f3336]">
          <Img src={c.image} className="aspect-[1.91/1] w-full object-cover" />
          <span className="absolute bottom-2 left-2 max-w-[90%] truncate rounded bg-black/70 px-1.5 py-0.5 text-xs text-white">
            {c.title ?? c.domain}
          </span>
        </div>
        <p className="mt-1 text-xs text-[#71767b]">From {c.domain}</p>
      </div>
    )
  }
  return (
    <div className="flex overflow-hidden rounded-2xl border border-[#2f3336] bg-black">
      <div className="flex w-28 shrink-0 items-center justify-center border-r border-[#2f3336] bg-[#16181c]">
        {c.image && <Img src={c.image} className="h-full w-full object-cover" />}
      </div>
      <div className="min-w-0 p-3">
        <p className="truncate text-sm text-[#71767b]">{c.domain}</p>
        <p className="truncate text-sm text-[#e7e9ea]">{c.title ?? c.domain}</p>
        {c.description && <p className="line-clamp-2 text-sm text-[#71767b]">{c.description}</p>}
      </div>
    </div>
  )
}

function LinkedIn({ c }: { c: Card }) {
  return (
    <div className="overflow-hidden rounded-lg border border-white/10 bg-[#1b1f23]">
      {c.image && <Img src={c.image} className="aspect-[1.91/1] w-full object-cover" />}
      <div className="px-3 py-2.5">
        <p className="line-clamp-2 text-sm font-semibold text-white/90">{c.title ?? c.domain}</p>
        <p className="mt-0.5 text-xs text-white/60">{c.domain}</p>
      </div>
    </div>
  )
}

function Google({ c, favicon }: { c: Card; favicon: string | null }) {
  const path = new URL(c.url).pathname.split('/').filter(Boolean).slice(0, 2)
  return (
    <div className="rounded-lg border border-white/10 bg-[#202124] p-4">
      <div className="flex items-center gap-2.5">
        <span className="flex h-7 w-7 shrink-0 items-center justify-center overflow-hidden rounded-full bg-white">
          {favicon && <Img src={favicon} className="h-4 w-4" />}
        </span>
        <div className="min-w-0 leading-tight">
          <p className="truncate text-sm text-[#dadce0]">{c.siteName ?? c.domain}</p>
          <p className="truncate text-xs text-[#bdc1c6]">
            https://{c.domain}
            {path.map((p) => ` › ${p}`).join('')}
          </p>
        </div>
      </div>
      <p className="mt-2 line-clamp-1 text-lg text-[#8ab4f8]">{c.title ?? c.domain}</p>
      {c.description && <p className="line-clamp-2 text-sm text-[#bdc1c6]">{c.description}</p>}
    </div>
  )
}

export function PlatformPreviews({ meta, finalUrl }: { meta: PageMeta; finalUrl: string }) {
  const og = cardFrom(meta, finalUrl)
  const x = cardFrom(meta, finalUrl, 'twitter')
  const large = (meta.twitter.card ?? '').toLowerCase() === 'summary_large_image'
  return (
    <div className="grid gap-6 md:grid-cols-2">
      <Frame icon={FaWhatsapp} name="WhatsApp" color="text-emerald-400">
        <WhatsApp c={og} />
      </Frame>
      <Frame icon={FaFacebook} name="Facebook" color="text-blue-400">
        <Facebook c={og} />
      </Frame>
      <Frame icon={FaXTwitter} name={large ? 'X · large card' : 'X · summary card'} color="text-white">
        <XCard c={x} large={large} />
      </Frame>
      <Frame icon={FaLinkedin} name="LinkedIn" color="text-sky-400">
        <LinkedIn c={og} />
      </Frame>
      <div className="md:col-span-2">
        <Frame icon={FaGoogle} name="Google search" color="text-amber-300">
          <Google c={{ ...og, title: meta.title ?? og.title, description: meta.description ?? og.description }} favicon={meta.favicon} />
        </Frame>
      </div>
    </div>
  )
}
