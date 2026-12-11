import { createFileRoute, Link } from '@tanstack/react-router'
import type { ToolId } from '@jgb/core/tools'
import { Bullets, EmailLink, LegalPage, LegalSection } from '@/components/LegalPage'
import { fillNodes } from '@/lib/i18n-nodes'
import { useI18n } from '@/lib/i18n'
import { legalContext, legalOf } from '@/lib/legal-i18n'
import { pageSeo, SITE } from '@/site'
import { needsFullLoad } from '@/lib/full-load'

export const Route = createFileRoute('/privacy')({
  beforeLoad: legalContext,
  head: ({ match }) => {
    const t = legalOf(match.context.i18n.locale, match.context.legal)
    return pageSeo('/privacy', t('privacy.seoTitle'), t('privacy.seoDescription', { site: SITE.name }), match.context.i18n.locale)
  },
  component: PrivacyPage,
})

/** Which page each tool lives at; its name comes from the main catalog and what happens to your data from `privacy.tools.data.<id>`. Keep in sync with the server code and the app. */
const TOOL_DATA: [tool: ToolId, path: string][] = [
  ['text', '/text'],
  ['is-it-down', '/is-it-down'],
  ['qr', '/qr'],
  ['youtube', '/thumbnail'],
  ['password', '/password-generator'],
  ['ip', '/my-ip'],
  ['image', '/image-compressor'],
  ['link-preview', '/link-preview'],
  ['word-counter', '/word-counter'],
  ['proofreader', '/proofreader'],
]

const LINK_CLASS = 'font-semibold text-white underline decoration-purple-400 underline-offset-4'

function PrivacyPage() {
  const { locale, t: main } = useI18n()
  const names = {
    text: main('tools.text.name'),
    isItDown: main('tools.is-it-down.name'),
    youtube: main('tools.youtube.name'),
    linkPreview: main('tools.link-preview.name'),
    ip: main('tools.ip.name'),
  }
  const t = legalOf(locale, Route.useRouteContext().legal)
  const site = SITE.name
  const company = SITE.company.name
  const country = SITE.company.country
  const emailSubject = t('privacy.rights.emailSubject')
  return (
    <LegalPage
      t={t}
      path="/privacy"
      title={t('privacy.title')}
      updated={t('privacy.updated')}
      intro={t('privacy.intro', { site, company, country })}
    >
      <LegalSection id="short-version" title={t('privacy.short.title')}>
        <Bullets items={[t('privacy.short.b1'), t('privacy.short.b2'), t('privacy.short.b3'), t('privacy.short.b4')]} />
      </LegalSection>

      <LegalSection id="why" title={t('privacy.why.title')}>
        <p>{t('privacy.why.p1', { site })}</p>
        <p>{t('privacy.why.p2')}</p>
      </LegalSection>

      <LegalSection id="tools" title={t('privacy.tools.title')}>
        <div className="overflow-hidden rounded-2xl border border-white/10">
          <table className="w-full text-left text-sm">
            <thead className="bg-white/5 text-slate-200">
              <tr>
                <th scope="col" className="w-1/3 px-4 py-3 font-semibold">
                  {t('privacy.tools.toolHeading')}
                </th>
                <th scope="col" className="px-4 py-3 font-semibold">
                  {t('privacy.tools.dataHeading')}
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/10">
              {TOOL_DATA.map(([id, path]) => (
                <tr key={id} className="align-top">
                  <th scope="row" className="px-4 py-3 font-semibold text-white">
                    <Link to={path} reloadDocument={needsFullLoad(path)} className="underline-offset-4 hover:underline">
                      {main(`tools.${id}.name`)}
                    </Link>
                  </th>
                  <td className="px-4 py-3">{t(`privacy.tools.data.${id}`)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p>
          {fillNodes(t('privacy.tools.clear', { clearLabel: '{clearLabel}' }), {
            clearLabel: <strong className="text-white">{t('privacy.tools.clearLabel')}</strong>,
          })}
        </p>
      </LegalSection>

      <LegalSection id="usage" title={t('privacy.usage.title')}>
        <p>{t('privacy.usage.p1')}</p>
        <p>{t('privacy.usage.p2')}</p>
      </LegalSection>

      <LegalSection id="ads" title={t('privacy.ads.title')}>
        <p>{t('privacy.ads.p1')}</p>
        <p>{t('privacy.ads.p2')}</p>
        <p>{t('privacy.ads.p3', { adPrivacyPath: `${main('menu.about')} → ${main('about.adPrivacy')}` })}</p>
        <p>
          {fillNodes(
            t('privacy.ads.p4', { partnerLink: '{partnerLink}', adCenterLink: '{adCenterLink}', adChoicesLink: '{adChoicesLink}' }),
            {
              partnerLink: (
                <a
                  href="https://policies.google.com/technologies/partner-sites"
                  className={LINK_CLASS}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  {t('privacy.ads.partnerLinkText')}
                </a>
              ),
              adCenterLink: (
                <a href="https://myadcenter.google.com/" className={LINK_CLASS} target="_blank" rel="noopener noreferrer">
                  {t('privacy.ads.adCenterLinkText')}
                </a>
              ),
              adChoicesLink: (
                <a href="https://youradchoices.com/" className={LINK_CLASS} target="_blank" rel="noopener noreferrer">
                  {t('privacy.ads.adChoicesLinkText')}
                </a>
              ),
            },
          )}
        </p>
      </LegalSection>

      <LegalSection id="errors" title={t('privacy.errors.title')}>
        <p>{t('privacy.errors.p1')}</p>
      </LegalSection>

      <LegalSection id="push" title={t('privacy.push.title')}>
        <p>{t('privacy.push.p1')}</p>
        <p>{t('privacy.push.p2')}</p>
      </LegalSection>

      <LegalSection id="cookies" title={t('privacy.cookies.title')}>
        <Bullets
          items={[
            fillNodes(t('privacy.cookies.b1', { ...names, name: '{name}' }), { name: <strong className="text-white">jgb_device</strong> }),
            fillNodes(t('privacy.cookies.b2', { name: '{name}' }), { name: <strong className="text-white">locale</strong> }),
            t('privacy.cookies.b3', names),
            t('privacy.cookies.b4'),
            t('privacy.cookies.b5'),
          ]}
        />
        <p>{t('privacy.cookies.p1')}</p>
      </LegalSection>

      <LegalSection id="ip" title={t('privacy.ip.title')}>
        <p>{t('privacy.ip.p1')}</p>
        <Bullets items={[t('privacy.ip.b1', names), t('privacy.ip.b2'), t('privacy.ip.b3', names), t('privacy.ip.b4')]} />
      </LegalSection>

      <LegalSection id="providers" title={t('privacy.providers.title')}>
        <p>{t('privacy.providers.p1')}</p>
        <Bullets
          items={[
            t('privacy.providers.b1'),
            t('privacy.providers.b2'),
            t('privacy.providers.b3'),
            t('privacy.providers.b4'),
            t('privacy.providers.b5', names),
          ]}
        />
        <p>{t('privacy.providers.p2', { country })}</p>
      </LegalSection>

      <LegalSection id="retention" title={t('privacy.retention.title')}>
        <Bullets
          items={[
            t('privacy.retention.b1'),
            t('privacy.retention.b2'),
            t('privacy.retention.b3'),
            t('privacy.retention.b4'),
            t('privacy.retention.b5'),
          ]}
        />
      </LegalSection>

      <LegalSection id="rights" title={t('privacy.rights.title')}>
        <p>
          {fillNodes(t('privacy.rights.p1', { emailLink: '{emailLink}' }), {
            emailLink: <EmailLink email={SITE.email} subject={emailSubject} />,
          })}
        </p>
      </LegalSection>

      <LegalSection id="children" title={t('privacy.children.title')}>
        <p>{t('privacy.children.p1', { site })}</p>
      </LegalSection>

      <LegalSection id="changes" title={t('privacy.changes.title')}>
        <p>{t('privacy.changes.p1')}</p>
      </LegalSection>

      <LegalSection id="contact" title={t('privacy.contact.title')}>
        <p>
          {fillNodes(t('privacy.contact.p1', { company, emailLink: '{emailLink}', termsLink: '{termsLink}' }), {
            emailLink: <EmailLink email={SITE.email} subject={t('privacy.contact.emailSubject')} />,
            termsLink: (
              <Link to="/terms" className={LINK_CLASS}>
                {t('privacy.contact.termsLinkText')}
              </Link>
            ),
          })}
        </p>
      </LegalSection>
    </LegalPage>
  )
}
