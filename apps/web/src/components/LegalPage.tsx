import type { ReactNode } from 'react'
import { useI18n } from '@/lib/i18n'
import type { LegalT } from '@/lib/legal-i18n'
import { Footer } from './Footer'
import { PageLayout } from './PageLayout'

/**
 * Shared frame for the text pages (privacy policy, terms, contact): title, date, readable column. In
 * French and Spanish, pages with a `path` say the English version prevails and link to it.
 */
export function LegalPage({
  t,
  path,
  title,
  intro,
  updated,
  children,
}: {
  t: LegalT
  /** The English page, for the "English version prevails" note (privacy and terms). */
  path?: '/privacy' | '/terms'
  title: string
  intro: ReactNode
  /** The date, already written in the page's language ("6 décembre 2026"). */
  updated?: string
  children: ReactNode
}) {
  const { locale } = useI18n()
  return (
    <PageLayout gradientFrom="from-slate-950" gradientVia="via-purple-950/30" gradientTo="to-slate-950">
      <main className="w-full flex-1">
        <article className="container mx-auto max-w-3xl px-6 py-10 md:px-8 md:py-14">
          <header className="mb-10">
            <h1 className="mb-4 text-4xl font-black tracking-tight text-white md:text-5xl">{title}</h1>
            <p className="text-lg text-slate-300">{intro}</p>
            {updated && <p className="mt-3 text-sm text-slate-400">{t('frame.updated', { date: updated })}</p>}
            {path && locale !== 'en' && (
              <p lang={locale} className="mt-4 rounded-xl border border-white/10 bg-white/5 px-4 py-3 text-sm text-slate-300">
                {t('frame.englishPrevails')}{' '}
                <a href={path} hrefLang="en" className="font-semibold text-white underline decoration-purple-400 underline-offset-4">
                  {t('frame.englishLink')}
                </a>
              </p>
            )}
          </header>
          <div className="space-y-10 text-base leading-relaxed text-slate-300">{children}</div>
        </article>
      </main>
      <Footer />
    </PageLayout>
  )
}

/** A titled section; `id` makes it linkable (e.g. /privacy#cookies). */
export function LegalSection({ id, title, children }: { id?: string; title: string; children: ReactNode }) {
  return (
    <section id={id} aria-labelledby={id && `${id}-title`} className="scroll-mt-28 space-y-4">
      <h2 id={id && `${id}-title`} className="text-2xl font-bold text-white">
        {title}
      </h2>
      {children}
    </section>
  )
}

export function Bullets({ items }: { items: ReactNode[] }) {
  return (
    <ul className="list-disc space-y-2 pl-6 marker:text-purple-400">
      {items.map((item, i) => (
        <li key={i}>{item}</li>
      ))}
    </ul>
  )
}

/** Inline mailto link to the site's contact address. */
export function EmailLink({ email, subject }: { email: string; subject?: string }) {
  const href = `mailto:${email}${subject ? `?subject=${encodeURIComponent(subject)}` : ''}`
  return (
    <a href={href} className="font-semibold text-white underline decoration-purple-400 underline-offset-4 hover:decoration-white">
      {email}
    </a>
  )
}
