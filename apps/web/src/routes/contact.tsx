import { createFileRoute, Link } from '@tanstack/react-router'
import { FaBug, FaEnvelope, FaLightbulb, FaUserShield } from 'react-icons/fa'
import { EmailLink, LegalPage } from '@/components/LegalPage'
import { useI18n } from '@/lib/i18n'
import { fillNodes } from '@/lib/i18n-nodes'
import { legalContext, legalOf } from '@/lib/legal-i18n'
import { pageSeo, SITE } from '@/site'

export const Route = createFileRoute('/contact')({
  beforeLoad: legalContext,
  head: ({ match }) => {
    const t = legalOf(match.context.i18n.locale, match.context.legal)
    return pageSeo(
      '/contact',
      t('contact.seoTitle'),
      t('contact.seoDescription', { site: SITE.name }),
      match.context.i18n.locale,
      'ContactPage',
    )
  },
  component: ContactPage,
})

const TOPICS = [
  { id: 'bug', icon: FaBug },
  { id: 'idea', icon: FaLightbulb },
  { id: 'privacy', icon: FaUserShield },
] as const

function ContactPage() {
  const { locale } = useI18n()
  const t = legalOf(locale, Route.useRouteContext().legal)
  return (
    <LegalPage t={t} title={t('contact.title')} intro={t('contact.intro')}>
      <a
        href={`mailto:${SITE.email}`}
        className="flex items-center gap-4 rounded-3xl border border-white/15 bg-slate-900/80 p-6 transition-colors hover:border-purple-400/60 hover:bg-slate-900 md:p-6"
      >
        <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-linear-to-br from-purple-500 to-pink-500">
          <FaEnvelope className="text-2xl text-white" aria-hidden="true" />
        </span>
        <span className="min-w-0">
          <span className="block text-sm text-slate-400">{t('contact.emailLabel')}</span>
          <span className="block break-words text-lg font-bold text-white sm:text-2xl">{SITE.email}</span>
        </span>
      </a>

      <ul className="grid gap-4 md:grid-cols-3">
        {TOPICS.map(({ id, icon: Icon }) => (
          <li key={id} className="rounded-2xl border border-white/10 bg-white/5 p-5">
            <Icon className="mb-3 text-xl text-purple-300" aria-hidden="true" />
            <h2 className="mb-1 font-bold text-white">{t(`contact.topics.${id}.title`)}</h2>
            <p className="mb-3 text-sm">{t(`contact.topics.${id}.text`)}</p>
            <EmailLink email={SITE.email} subject={t(`contact.topics.${id}.subject`)} />
          </li>
        ))}
      </ul>

      <p className="text-sm text-slate-400">
        {fillNodes(
          t('contact.footer', {
            site: SITE.name,
            company: SITE.company.name,
            country: SITE.company.country,
            privacyLink: '{privacyLink}',
            termsLink: '{termsLink}',
          }),
          {
            privacyLink: (
              <Link to="/privacy" className="font-semibold text-white underline-offset-4 hover:underline">
                {t('contact.privacyLink')}
              </Link>
            ),
            termsLink: (
              <Link to="/terms" className="font-semibold text-white underline-offset-4 hover:underline">
                {t('contact.termsLink')}
              </Link>
            ),
          },
        )}
      </p>
    </LegalPage>
  )
}
