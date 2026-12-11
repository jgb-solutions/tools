import { useState, useSyncExternalStore } from 'react'
import type { IconType } from 'react-icons'
import { FaEnvelope, FaFacebook, FaLink, FaLinkedin, FaPinterest, FaShareAlt, FaTelegram, FaWhatsapp } from 'react-icons/fa'
import { FaXTwitter } from 'react-icons/fa6'
import { useT } from '@/lib/i18n'

/**
 * Share buttons for every shareable page (home, tools, guides): WhatsApp, Facebook, X, Telegram,
 * Pinterest, LinkedIn and email, plus "Copy link" and the phone's own share sheet (which reaches
 * Instagram, Messenger, SMS…). Plain links: no third-party scripts, cookies or trackers. What the
 * shared link looks like comes from the page's seo() tags and its 1200×630 share image.
 */
type Props = {
  /** The page's absolute (canonical) URL. */
  url: string
  /** What the post or message says. */
  text: string
  /** The page's share image (absolute URL), for Pinterest. */
  image: string
  label?: string
}

const enc = encodeURIComponent
const noSubscribe = () => () => {}

const BUTTON =
  'flex h-12 w-12 cursor-pointer items-center justify-center rounded-2xl border border-white/10 bg-black/30 text-slate-300 transition-all duration-200 hover:scale-110 hover:border-white/15'

export function ShareButtons({ url, text, image, label: given }: Props) {
  const t = useT()
  const label = given ?? t('site.share.tool')
  const [copied, setCopied] = useState(false)
  // The share sheet only exists in the browser (mostly phones): its button appears after hydration.
  const canShare = useSyncExternalStore(
    noSubscribe,
    () => typeof navigator.share === 'function',
    () => false,
  )

  const links: { name: string; icon: IconType; color: string; href: string }[] = [
    {
      name: 'WhatsApp',
      icon: FaWhatsapp,
      color: 'hover:text-emerald-400 hover:bg-emerald-400/10',
      href: `https://wa.me/?text=${enc(`${text} ${url}`)}`,
    },
    {
      name: 'Facebook',
      icon: FaFacebook,
      color: 'hover:text-blue-500 hover:bg-blue-500/10',
      href: `https://www.facebook.com/sharer/sharer.php?u=${enc(url)}`,
    },
    {
      name: 'X',
      icon: FaXTwitter,
      color: 'hover:text-white hover:bg-white/10',
      href: `https://x.com/intent/post?text=${enc(text)}&url=${enc(url)}`,
    },
    {
      name: 'Telegram',
      icon: FaTelegram,
      color: 'hover:text-blue-400 hover:bg-blue-400/10',
      href: `https://t.me/share/url?url=${enc(url)}&text=${enc(text)}`,
    },
    {
      name: 'Pinterest',
      icon: FaPinterest,
      color: 'hover:text-red-500 hover:bg-red-500/10',
      href: `https://pinterest.com/pin/create/button/?url=${enc(url)}&media=${enc(image)}&description=${enc(text)}`,
    },
    {
      name: 'LinkedIn',
      icon: FaLinkedin,
      color: 'hover:text-sky-500 hover:bg-sky-500/10',
      href: `https://www.linkedin.com/sharing/share-offsite/?url=${enc(url)}`,
    },
  ]

  async function copy() {
    try {
      await navigator.clipboard.writeText(url)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch {
      window.prompt(t('site.share.copyPrompt'), url)
    }
  }

  return (
    <section aria-label={label} className="mt-12 text-center md:mt-16">
      <p className="mb-5 text-[11px] font-bold uppercase tracking-[0.2em] text-slate-300">{label}</p>
      <ul className="mx-auto flex max-w-md flex-wrap items-center justify-center gap-3 md:max-w-none md:gap-4">
        {links.map((s) => (
          <li key={s.name}>
            <a
              href={s.href}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={t('site.share.on', { name: s.name })}
              title={s.name}
              className={`${BUTTON} ${s.color}`}
            >
              <s.icon className="text-xl" aria-hidden="true" />
            </a>
          </li>
        ))}
        <li>
          <a
            href={`mailto:?subject=${enc(text)}&body=${enc(`${text}\n${url}`)}`}
            aria-label={t('site.share.email')}
            title={t('site.share.emailTitle')}
            className={`${BUTTON} hover:bg-amber-400/10 hover:text-amber-300`}
          >
            <FaEnvelope className="text-xl" aria-hidden="true" />
          </a>
        </li>
        <li>
          <button
            type="button"
            onClick={copy}
            aria-label={t('site.share.copy')}
            title={t('site.share.copy')}
            className={`${BUTTON} hover:bg-white/10 hover:text-white`}
          >
            <FaLink className="text-xl" aria-hidden="true" />
          </button>
        </li>
        {canShare && (
          <li>
            <button
              type="button"
              onClick={() => navigator.share({ title: text, url }).catch(() => {})}
              aria-label={t('site.share.more')}
              title={t('site.share.moreTitle')}
              className={`${BUTTON} hover:bg-white/10 hover:text-white`}
            >
              <FaShareAlt className="text-xl" aria-hidden="true" />
            </button>
          </li>
        )}
      </ul>
      <p className="mt-3 h-5 text-sm text-emerald-400" role="status" aria-live="polite">
        {copied ? t('site.share.copied') : ''}
      </p>
    </section>
  )
}
