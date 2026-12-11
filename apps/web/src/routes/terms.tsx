import { createFileRoute, Link } from '@tanstack/react-router'
import { Bullets, EmailLink, LegalPage, LegalSection } from '@/components/LegalPage'
import { useI18n } from '@/lib/i18n'
import { fillNodes } from '@/lib/i18n-nodes'
import { legalContext, legalOf } from '@/lib/legal-i18n'
import { pageSeo, SITE } from '@/site'

export const Route = createFileRoute('/terms')({
  beforeLoad: legalContext,
  head: ({ match }) => {
    const t = legalOf(match.context.i18n.locale, match.context.legal)
    return pageSeo('/terms', t('terms.seoTitle'), t('terms.seoDescription', { site: SITE.name }), match.context.i18n.locale)
  },
  component: TermsPage,
})

const link = 'font-semibold text-white underline decoration-purple-400 underline-offset-4'

function TermsPage() {
  const { locale, t: main } = useI18n()
  const t = legalOf(locale, Route.useRouteContext().legal)
  const vars = { site: SITE.name, company: SITE.company.name, country: SITE.company.country }
  return (
    <LegalPage t={t} path="/terms" title={t('terms.title')} updated={t('terms.updated')} intro={t('terms.intro', vars)}>
      <LegalSection id="short-version" title={t('terms.shortVersion.title')}>
        <Bullets
          items={[
            fillNodes(t('terms.shortVersion.b1', { ...vars, asIs: '{asIs}' }), {
              asIs: <strong className="text-white">{t('terms.shortVersion.b1Strong')}</strong>,
            }),
            fillNodes(t('terms.shortVersion.b2', { ...vars, strong: '{strong}' }), {
              strong: <strong className="text-white">{t('terms.shortVersion.b2Strong')}</strong>,
            }),
            t('terms.shortVersion.b3'),
          ]}
        />
      </LegalSection>

      <LegalSection id="service" title={t('terms.service.title')}>
        <p>{t('terms.service.p1', vars)}</p>
      </LegalSection>

      <LegalSection id="as-is" title={t('terms.asIs.title')}>
        <p>{t('terms.asIs.p1')}</p>
      </LegalSection>

      <LegalSection id="your-responsibility" title={t('terms.responsibility.title')}>
        <p>{t('terms.responsibility.p1', vars)}</p>
        <p>{t('terms.responsibility.p2')}</p>
      </LegalSection>

      <LegalSection id="acceptable-use" title={t('terms.acceptableUse.title')}>
        <p>{t('terms.acceptableUse.lead', vars)}</p>
        <Bullets
          items={[
            t('terms.acceptableUse.b1'),
            t('terms.acceptableUse.b2'),
            t('terms.acceptableUse.b3'),
            t('terms.acceptableUse.b4', { isItDown: main('tools.is-it-down.name'), linkPreview: main('tools.link-preview.name') }),
            t('terms.acceptableUse.b5'),
            t('terms.acceptableUse.b6'),
          ]}
        />
        <p>
          {fillNodes(t('terms.acceptableUse.p1', { email: '{email}' }), {
            email: <EmailLink email={SITE.email} subject={t('terms.acceptableUse.misuseSubject')} />,
          })}
        </p>
      </LegalSection>

      <LegalSection id="content" title={t('terms.content.title')}>
        <p>{t('terms.content.p1')}</p>
      </LegalSection>

      <LegalSection id="third-parties" title={t('terms.thirdParties.title')}>
        <p>{t('terms.thirdParties.p1')}</p>
      </LegalSection>

      <LegalSection id="liability" title={t('terms.liability.title')}>
        <p>{t('terms.liability.p1', vars)}</p>
        <p>{t('terms.liability.p2')}</p>
      </LegalSection>

      <LegalSection id="indemnity" title={t('terms.indemnity.title')}>
        <p>{t('terms.indemnity.p1', vars)}</p>
      </LegalSection>

      <LegalSection id="privacy" title={t('terms.privacy.title')}>
        <p>
          {fillNodes(t('terms.privacy.p1', { privacyLink: '{privacyLink}' }), {
            privacyLink: (
              <Link to="/privacy" className={link}>
                {t('terms.privacy.linkText')}
              </Link>
            ),
          })}
        </p>
      </LegalSection>

      <LegalSection id="changes" title={t('terms.changes.title')}>
        <p>{t('terms.changes.p1', vars)}</p>
      </LegalSection>

      <LegalSection id="contact" title={t('terms.contact.title')}>
        <p>
          {fillNodes(t('terms.contact.p1', { email: '{email}' }), {
            email: <EmailLink email={SITE.email} subject={t('terms.contact.subject')} />,
          })}
        </p>
      </LegalSection>
    </LegalPage>
  )
}
