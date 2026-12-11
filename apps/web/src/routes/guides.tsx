import { createFileRoute, Link } from '@tanstack/react-router'
import { Fragment } from 'react'
import { FaArrowRight, FaBookOpen } from 'react-icons/fa'
import { AdSlot } from '@/components/AdSlot'
import { ShareButtons } from '@/components/ShareButtons'
import { Footer } from '@/components/Footer'
import { PageLayout } from '@/components/PageLayout'
import { GuideSteps } from '@/components/tool/sections'
import { guidesSeo, localUrl, ogImageUrl, SITE } from '@/site'
import { localizedGuide } from '@jgb/core/tool-guides-i18n'
import { useLocalTools } from '@/lib/local-tools'
import { needsFullLoad } from '@/lib/full-load'
import { i18nOf, useI18n } from '@/lib/i18n'

export const Route = createFileRoute('/guides')({
  head: ({ match }) => guidesSeo(i18nOf(match.context.i18n)),
  component: GuidesPage,
})

function GuidesPage() {
  const { t, locale } = useI18n()
  const tools = useLocalTools()
  return (
    <PageLayout gradientFrom="from-slate-950" gradientVia="via-purple-950/30" gradientTo="to-slate-950">
      <main className="w-full flex-1">
        <div className="container mx-auto max-w-5xl px-6 py-10 md:px-8 md:py-14">
          <header className="mb-10 text-center">
            <div className="mb-6 inline-flex h-16 w-16 items-center justify-center rounded-3xl border border-white/15 bg-white/10">
              <FaBookOpen className="text-3xl text-white" aria-hidden="true" />
            </div>
            <h1 className="mb-4 text-4xl font-black tracking-tight text-white md:text-5xl">{t('site.guides.title')}</h1>
            <p className="mx-auto max-w-xl text-lg text-slate-300">{t('site.guides.intro')}</p>
          </header>

          {/* Table of contents */}
          <nav aria-label={t('site.guides.contents')} className="mb-14">
            <ul className="flex flex-wrap justify-center gap-2">
              {tools.map((tool) => (
                <li key={tool.id}>
                  <a
                    href={`#${tool.slug}`}
                    className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/8 px-4 py-2 text-sm font-semibold text-slate-100 transition-colors hover:bg-white/15"
                  >
                    <tool.icon className={tool.theme.accent} aria-hidden="true" /> {tool.name}
                  </a>
                </li>
              ))}
            </ul>
          </nav>

          <div className="space-y-16">
            {tools.map((tool, i) => (
              <Fragment key={tool.id}>
                <article aria-labelledby={tool.slug} className="rounded-3xl border border-white/10 bg-slate-900/80 p-6 md:p-6">
                  <div className="mb-6 flex flex-wrap items-center gap-4">
                    <span className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl ${tool.iconBg}`}>
                      <tool.icon className="text-xl text-white" aria-hidden="true" />
                    </span>
                    <div className="min-w-0 flex-1">
                      <h2 id={tool.slug} className="scroll-mt-28 text-2xl font-bold text-white">
                        {tool.name}
                      </h2>
                      <p className="text-sm text-slate-300">{tool.description}</p>
                    </div>
                    <Link
                      to={tool.path}
                      reloadDocument={needsFullLoad(tool.path)}
                      className={`inline-flex items-center gap-2 rounded-full border px-4 py-2 text-sm font-bold uppercase tracking-wider transition-colors hover:text-white ${tool.badge}`}
                    >
                      {t('site.guides.open')} <span className="sr-only">{tool.name}</span>
                      <FaArrowRight className="text-xs" aria-hidden="true" />
                    </Link>
                  </div>
                  <GuideSteps guide={localizedGuide(tool.id, 'web', locale)} accent={tool.theme.accent} />
                </article>
                {/* Ads between guides: after the 2nd and the 5th. */}
                {(i === 1 || i === 4) && <AdSlot />}
              </Fragment>
            ))}
          </div>
          <ShareButtons
            url={localUrl('/guides', locale)}
            text={t('site.guides.shareText', { name: SITE.name })}
            image={ogImageUrl('home')}
            label={t('site.guides.share')}
          />
          <AdSlot className="mt-10" />
        </div>
      </main>
      <Footer />
    </PageLayout>
  )
}
