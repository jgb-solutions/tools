import { LANGUAGE_LABELS, pathIn } from '@jgb/core/locale-path'
import { SITE_LOCALES } from '@jgb/core/site-locales'
import { useRouterState } from '@tanstack/react-router'
import { useEffect, useRef } from 'react'
import { FaCheck, FaGlobe } from 'react-icons/fa'
import { useI18n } from '@/lib/i18n'
import { rememberLocale } from '@/lib/locale-cookie'

/**
 * The header's globe button: the same page in English, Français or Español, each in its own
 * name. A <details> with plain links, so it works before the page's code loads
 * and crawlers follow it to every language; picking one is remembered (lib/locale-cookie.ts) and opens
 * that language's address with a full page load (each language is its own page).
 */
export function LanguageMenu() {
  const { locale, t } = useI18n()
  const href = useRouterState({ select: (state) => state.location.href })
  const menu = useRef<HTMLDetailsElement>(null)

  // Closes on a click outside or Escape, like the site's other menus.
  useEffect(() => {
    const close = (event: Event) => {
      const details = menu.current
      if (!details?.open) return
      if (event instanceof KeyboardEvent ? event.key === 'Escape' : !details.contains(event.target as Node)) {
        details.open = false
        if (event instanceof KeyboardEvent) details.querySelector('summary')?.focus()
      }
    }
    document.addEventListener('pointerdown', close)
    document.addEventListener('keydown', close)
    return () => {
      document.removeEventListener('pointerdown', close)
      document.removeEventListener('keydown', close)
    }
  }, [])

  return (
    <details
      ref={menu}
      className="relative"
      data-languages=""
      // Opening puts focus on the current language, so arrow keys start from there.
      onToggle={(event) => {
        if (event.currentTarget.open) event.currentTarget.querySelector<HTMLAnchorElement>('a[aria-current]')?.focus()
      }}
    >
      {/* Named by its text (no aria-label), so the visible "EN" is part of what screen readers and voice control hear. */}
      <summary
        title={t('site.language.label')}
        className="inline-flex h-10 cursor-pointer list-none items-center gap-1.5 rounded-full px-3 text-sm font-medium text-slate-200 hover:bg-white/10 hover:text-white [&::-webkit-details-marker]:hidden"
      >
        <FaGlobe className="text-sm text-slate-300" aria-hidden="true" />
        <span className="sr-only">{`${t('site.language.choose')}: ${LANGUAGE_LABELS[locale]}`}</span>
        <span className="hidden uppercase sm:inline">{locale}</span>
      </summary>
      <ul
        aria-label={t('site.language.label')}
        onKeyDown={(event) => {
          // Arrow keys, Home and End move between the languages (wrapping); Tab leaves as usual.
          const links = [...event.currentTarget.querySelectorAll<HTMLAnchorElement>('a')]
          const at = links.indexOf(document.activeElement as HTMLAnchorElement)
          const next =
            event.key === 'ArrowDown'
              ? (at + 1) % links.length
              : event.key === 'ArrowUp'
                ? (at - 1 + links.length) % links.length
                : event.key === 'Home'
                  ? 0
                  : event.key === 'End'
                    ? links.length - 1
                    : -1
          if (next === -1) return
          event.preventDefault()
          links[next]?.focus()
        }}
        className="absolute right-0 top-full z-50 mt-2 w-44 rounded-2xl border border-white/10 bg-slate-900 p-1.5 shadow-2xl shadow-black/50"
      >
        {SITE_LOCALES.map((code) => (
          <li key={code}>
            <a
              href={pathIn(href, code)}
              hrefLang={code}
              lang={code}
              aria-current={code === locale ? 'true' : undefined}
              onClick={() => rememberLocale(code)}
              className="flex min-h-10 items-center justify-between gap-3 rounded-xl px-3 text-sm text-slate-100 hover:bg-white/8 aria-[current]:font-semibold aria-[current]:text-[#F7961D]"
            >
              {LANGUAGE_LABELS[code]}
              {code === locale && <FaCheck className="text-xs" aria-hidden="true" />}
            </a>
          </li>
        ))}
      </ul>
    </details>
  )
}
