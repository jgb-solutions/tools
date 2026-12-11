import { LANGUAGE_LABELS, pathIn } from '@jgb/core/locale-path'
import { SITE_LOCALES } from '@jgb/core/site-locales'
import { useRouterState } from '@tanstack/react-router'
import { useI18n } from '@/lib/i18n'
import { rememberLocale } from '@/lib/locale-cookie'

/**
 * The footer's language list: the same page in each language, as plain links in their own names.
 * They work without JavaScript and crawlers follow them to every language; picking one is remembered
 * (lib/locale-cookie.ts), like the header's globe (LanguageMenu.tsx).
 */
export function LanguageSwitcher() {
  const { locale, t } = useI18n()
  const href = useRouterState({ select: (state) => state.location.href })
  return (
    <nav aria-label={t('site.language.label')} data-languages="">
      <ul className="flex flex-wrap items-center justify-center gap-x-4">
        {SITE_LOCALES.map((code) => (
          <li key={code}>
            <a
              href={pathIn(href, code)}
              hrefLang={code}
              lang={code}
              aria-current={code === locale ? 'true' : undefined}
              onClick={() => rememberLocale(code)}
              className={`inline-block py-2 underline-offset-4 ${code === locale ? 'font-semibold text-white' : 'text-slate-300 hover:text-white hover:underline'}`}
            >
              {LANGUAGE_LABELS[code]}
            </a>
          </li>
        ))}
      </ul>
    </nav>
  )
}
