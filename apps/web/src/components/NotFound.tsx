import { Link } from '@tanstack/react-router'
import { Footer } from './Footer'
import { PageLayout } from './PageLayout'
import { useT } from '@/lib/i18n'
import { useLocalTools } from '@/lib/local-tools'
import { needsFullLoad } from '@/lib/full-load'

/** The empty hook sits in the middle of the wall (the fifth of nine places). */
const EMPTY_HOOK = 4

/**
 * The 404 page: the tool wall, with every tool on its hook and one hook empty, where the missing
 * page would hang. The tools are real links, so the wall is also the way out. Its own chunk
 * (routes/__root.tsx loads it on demand): the tool registry stays out of the entry bundle.
 */
export default function NotFound() {
  const t = useT()
  const tools = useLocalTools()
  const cells = [...tools.slice(0, EMPTY_HOOK), null, ...tools.slice(EMPTY_HOOK)]
  return (
    <PageLayout gradientFrom="from-slate-950" gradientVia="via-purple-950/40" gradientTo="to-slate-950" centered>
      {/* React hoists this into <head>: the page is never indexed. */}
      <meta name="robots" content="noindex, follow" />
      <main className="flex-1 flex flex-col items-center justify-center text-center px-4 py-12 sm:py-16">
        <h1 className="text-4xl md:text-5xl font-black text-white mb-4">{t('site.notFound.title')}</h1>
        <p className="text-slate-300 text-lg mb-8 max-w-md">{t('site.notFound.text')}</p>
        <nav aria-label={t('site.home.toolsLabel')} className="nf-wall w-full max-w-md">
          <ul className="grid grid-cols-3 gap-x-2 gap-y-6">
            {cells.map((tool) =>
              tool ? (
                <li key={tool.id}>
                  <Link
                    to={tool.path}
                    reloadDocument={needsFullLoad(tool.path)}
                    className="group flex flex-col items-center gap-2 rounded-2xl px-1 py-1"
                  >
                    <span
                      className={`flex h-14 w-14 items-center justify-center rounded-2xl shadow-lg transition-transform duration-300 group-hover:-translate-y-1 group-hover:scale-105 ${tool.iconBg}`}
                    >
                      <tool.icon className="text-2xl text-white" aria-hidden="true" />
                    </span>
                    <span className="text-sm font-semibold leading-tight text-slate-200 group-hover:text-white">{tool.name}</span>
                  </Link>
                </li>
              ) : (
                <li key="empty" aria-hidden="true" className="flex flex-col items-center gap-2 px-1 py-1">
                  <span className="nf-missing flex h-14 w-14 items-center justify-center rounded-2xl border-2 border-dashed border-slate-500 text-sm font-black text-slate-400">
                    404
                  </span>
                  <span className="text-sm font-semibold leading-tight text-slate-400">{t('site.notFound.missing')}</span>
                </li>
              ),
            )}
          </ul>
        </nav>
        <Link to="/" className="btn rounded-full px-6 mt-10">
          {t('site.notFound.back')}
        </Link>
      </main>
      <Footer />
    </PageLayout>
  )
}
