import { createFileRoute, Link, useNavigate } from '@tanstack/react-router'
import { Fragment, useMemo } from 'react'
import { FaChevronRight, FaSearch } from 'react-icons/fa'
import { PageLayout, Footer } from '@/components'
import { AdSlot } from '@/components/AdSlot'
import { ShareButtons } from '@/components/ShareButtons'
import { ToolFilterBar } from '@/components/home/ToolFilterBar'
import { countByCategory, filterTools, parseToolFilter, type ToolFilter } from '@jgb/core/tool-filter'
import { homeSeo, localUrl, ogImageUrl, SITE } from '@/site'
import type { CategoryId } from '@/tools'
import { useI18n } from '@/lib/i18n'
import { fillNodes } from '@/lib/i18n-nodes'
import { useLocalCategories, useLocalTools } from '@/lib/local-tools'
import { needsFullLoad } from '@/lib/full-load'
import { i18nOf } from '@/lib/i18n'

export const Route = createFileRoute('/')({
  head: ({ match }) => homeSeo(i18nOf(match.context.i18n)),
  // Shareable filters: /?category=web&q=ip
  validateSearch: (s: Record<string, unknown>): ToolFilter => parseToolFilter(s),
  component: HomePage,
})

function HomePage() {
  const { category, q = '' } = Route.useSearch()
  const navigate = useNavigate({ from: Route.fullPath })
  // The search box lives in the top bar (SiteHeader) and keeps `q` in the URL; the chips set `category`.
  const setCategory = (c: CategoryId | undefined) =>
    navigate({ search: { category: c, q: q.trim() ? q : undefined }, replace: true, resetScroll: false })
  const clearAll = () => navigate({ search: {}, replace: true, resetScroll: false })

  const { t, locale } = useI18n()
  const allTools = useLocalTools()
  const categories = useLocalCategories()
  const tools = useMemo(() => filterTools(allTools, { category, q }), [allTools, category, q])
  const counts = useMemo(() => countByCategory(allTools, q), [allTools, q])
  const strong = (text: string | number) => <span className="font-semibold text-white">{text}</span>
  const filtered = Boolean(category || q.trim())

  return (
    <PageLayout gradientFrom="from-slate-950" gradientVia="via-slate-950" gradientTo="to-indigo-950/40">
      <main className="w-full flex-1">
        <div className="mx-auto w-full max-w-6xl px-4 py-5 md:px-6 md:py-7">
          <section className="mb-4 md:mb-5">
            <h1 className="text-2xl font-extrabold tracking-tight text-white md:text-3xl">{t('site.home.title')}</h1>
            <p className="mt-1 text-sm text-slate-300 md:text-base">{t('site.home.intro')}</p>
          </section>

          <ToolFilterBar category={category} counts={counts} onCategory={setCategory} />
          <div className="mb-3 mt-3 flex min-h-6 flex-wrap items-center gap-x-4 gap-y-1 text-sm text-slate-400">
            <p aria-live="polite">
              {filtered ? (
                <>
                  {fillNodes(t('site.home.showing', { shown: '{shown}', total: '{total}' }), {
                    shown: strong(tools.length),
                    total: strong(allTools.length),
                  })}
                  {category && (
                    <>
                      {' '}
                      {fillNodes(t('site.home.inCategory', { category: '{category}' }), {
                        category: strong(categories.find((c) => c.id === category)?.label ?? ''),
                      })}
                    </>
                  )}
                  {q.trim() && <> {fillNodes(t('site.home.forQuery', { query: '{query}' }), { query: strong(q.trim()) })}</>}
                </>
              ) : (
                fillNodes(t('site.home.count', { count: '{count}' }), { count: strong(allTools.length) })
              )}
            </p>
            {filtered && (
              <button type="button" onClick={clearAll} className="shrink-0 font-semibold text-amber-300 hover:text-amber-200">
                {t('site.home.clearFilters')}
              </button>
            )}
          </div>

          {tools.length === 0 && (
            <div className="flex w-full flex-col items-center gap-3 rounded-2xl border border-dashed border-white/15 px-6 py-10 text-center">
              <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-white/8">
                <FaSearch className="text-slate-400" aria-hidden="true" />
              </span>
              <div>
                <p className="font-bold text-white">{t('site.home.noMatchTitle')}</p>
                <p className="mt-0.5 text-sm text-slate-300">{t('site.home.noMatchText')}</p>
              </div>
              <button
                type="button"
                onClick={clearAll}
                className="btn rounded-full border-0 bg-white px-5 text-slate-950 hover:bg-slate-200"
              >
                {t('site.home.showAll')}
              </button>
            </div>
          )}
          <section aria-label={t('site.home.toolsLabel')} className="grid w-full grid-cols-1 gap-2.5 sm:grid-cols-2 md:gap-3">
            {tools.map((tool, i) => {
              return (
                <Fragment key={`${tool.path}|${category ?? ''}`}>
                  <Link
                    to={tool.path}
                    reloadDocument={needsFullLoad(tool.path)}
                    className={`group flex items-center gap-3.5 rounded-2xl border border-white/10 bg-slate-900/70 p-3.5 transition-colors hover:bg-slate-900 ${tool.cardHover}`}
                  >
                    <span className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-xl shadow-lg ${tool.iconBg}`}>
                      <tool.icon className="text-xl text-white" aria-hidden="true" />
                    </span>
                    <span className="min-w-0 flex-1">
                      <h2 className="text-base font-bold leading-tight text-white">{tool.name}</h2>
                      <span className="mt-0.5 line-clamp-2 block text-sm leading-snug text-slate-300">{tool.description}</span>
                    </span>
                    <FaChevronRight
                      className="shrink-0 text-xs text-slate-500 transition-transform group-hover:translate-x-0.5 group-hover:text-white"
                      aria-hidden="true"
                    />
                  </Link>
                  {/* An ad on its own full-width row after the first four tools, when more follow. */}
                  {i === 3 && tools.length > 4 && (
                    <div className="col-span-full py-2">
                      <AdSlot />
                    </div>
                  )}
                </Fragment>
              )
            })}
          </section>
          <ShareButtons
            url={localUrl('/', locale)}
            text={t('site.home.shareText', { name: SITE.name })}
            image={ogImageUrl('home')}
            label={t('site.home.share')}
          />
          <AdSlot className="mt-10" />
        </div>
      </main>

      <Footer />
    </PageLayout>
  )
}
