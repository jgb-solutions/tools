/// <reference types="vite/client" />
import { defaultLocaleRedirect } from '@jgb-solutions/kit/i18n'
import { siteLocaleFromPath } from '@jgb/core/site-locales'
import { onSite, pathIn } from '@jgb/core/locale-path'
import {
  type ErrorComponentProps,
  HeadContent,
  Link,
  Outlet,
  Scripts,
  createRootRoute,
  redirect,
  useRouterState,
} from '@tanstack/react-router'
import { TanStackRouterDevtools } from '@tanstack/react-router-devtools'
import * as React from 'react'
import appCss from '../styles/globals.css?url'
import { homeSeo, SITE } from '@/site'
import { PageLayout, Footer } from '@/components'
import { reportError } from '@/lib/error-reporting'
import { i18nFor, i18nOf, pagePath, useT } from '@/lib/i18n'
import { rememberLocale, switchTarget } from '@/lib/locale-cookie'
import { isTranslated } from '@/lib/translated-pages'

export const Route = createRootRoute({
  // The page's language, from its public address (/fr/…, /es/…; English unprefixed), and its
  // catalog (one per language, loaded once): pages and the frame read it with useT() (src/lib/i18n.ts).
  beforeLoad: async ({ location }) => {
    // English has no prefix: /en/guides moves to /guides for good.
    const english = defaultLocaleRedirect(pagePath(location))
    if (english) throw redirect({ href: `${onSite(english)}${location.searchStr}`, statusCode: 301 })
    return { i18n: await i18nFor(pagePath(location)) }
  },
  component: RootComponent,
  head: ({ match }) => ({
    meta: [
      { charSet: 'utf-8' },
      { name: 'viewport', content: 'width=device-width, initial-scale=1' },
      { name: 'theme-color', content: '#020617' },
      // Proves to Google AdSense that we own the site (no ad script needed for review).
      { name: 'google-adsense-account', content: SITE.adsense.client },
      ...homeSeo(i18nOf(match.context.i18n)).meta,
    ],
    links: [
      { rel: 'stylesheet', href: appCss },
      { rel: 'icon', href: '/favicon.ico', sizes: '48x48' },
      { rel: 'icon', href: '/favicon.svg', type: 'image/svg+xml' },
      { rel: 'apple-touch-icon', href: '/apple-touch-icon.png' },
      { rel: 'manifest', href: '/site.webmanifest' },
    ],
  }),
  shellComponent: RootDocument,
  notFoundComponent: NotFound,
  errorComponent: RootError,
})

function RootComponent() {
  // Marks the page as interactive (used by end-to-end tests to avoid typing before hydration).
  React.useEffect(() => {
    document.documentElement.dataset.hydrated = 'true'
    // First visit only: a translated page follows the browser's French or Spanish (a chosen
    // language, kept in the `locale` cookie, always wins). Never for automated browsers, so crawlers
    // and tests see each address as it is; never to a page that isn't translated yet.
    if (navigator.webdriver || !isTranslated(window.location.pathname)) return
    const here = window.location.pathname + window.location.search + window.location.hash
    const target = switchTarget({
      locale: siteLocaleFromPath(window.location.pathname),
      cookie: document.cookie,
      languages: navigator.languages,
      referrer: document.referrer,
      origin: window.location.origin,
    })
    if (!target) return
    rememberLocale(target)
    window.location.replace(pathIn(here, target))
  }, [])
  return <Outlet />
}

function Message({ title, body }: { title: string; body: string }) {
  const t = useT()
  return (
    <PageLayout gradientFrom="from-slate-950" gradientVia="via-purple-950/40" gradientTo="to-slate-950" centered>
      <main className="flex-1 flex flex-col items-center justify-center text-center px-6 py-12">
        <h1 className="text-4xl md:text-5xl font-black text-white mb-4">{title}</h1>
        <p className="text-slate-300 text-lg mb-8 max-w-md">{body}</p>
        <Link to="/" className="btn rounded-full px-6">
          {t('site.error.back')}
        </Link>
      </main>
      <Footer />
    </PageLayout>
  )
}

/** The tool wall with one empty hook (components/NotFound.tsx), in its own chunk: it lists every tool. */
const NotFoundPage = React.lazy(() => import('@/components/NotFound'))

function NotFound() {
  return (
    <React.Suspense fallback={null}>
      <NotFoundPage />
    </React.Suspense>
  )
}

function RootError({ error }: ErrorComponentProps) {
  const t = useT()
  React.useEffect(() => reportError(error), [error])
  return (
    <Message title={t('site.error.title')} body={import.meta.env.DEV && error instanceof Error ? error.message : t('site.error.text')} />
  )
}

const isAdminPath = (path: string) => path === '/admin' || path.startsWith('/admin/')

/**
 * Cloudflare Web Analytics: cookieless page views and Core Web Vitals, in the production build only
 * and when its site token is set (`CF_ANALYTICS_TOKEN` at build time). It never records query
 * strings, so nothing typed into a tool leaves the page. Not on admin pages; public pages don't
 * link to the admin, so in-page navigation (`spa`) never reaches it either.
 */
function VisitorMetrics() {
  const onAdmin = useRouterState({ select: (s) => isAdminPath(s.location.pathname) })
  if (!__PRODUCTION__ || !__CF_ANALYTICS_TOKEN__ || onAdmin) return null
  return (
    <script
      defer
      src="https://static.cloudflareinsights.com/beacon.min.js"
      data-cf-beacon={JSON.stringify({ token: __CF_ANALYTICS_TOKEN__, spa: true })}
    />
  )
}

function RootDocument({ children }: { children: React.ReactNode }) {
  return (
    <html lang={useRouterState({ select: (state) => siteLocaleFromPath(pagePath(state.location)) })}>
      <head>
        <HeadContent />
      </head>
      <body>
        {children}
        {import.meta.env.DEV && <TanStackRouterDevtools position="bottom-right" />}
        <VisitorMetrics />
        <Scripts />
      </body>
    </html>
  )
}
