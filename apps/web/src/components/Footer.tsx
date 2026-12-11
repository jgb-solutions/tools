import { byCategory, iconPath, otherJgbProducts } from '@jgb/core/jgb-products'
import { Link } from '@tanstack/react-router'
import { SITE } from '@/site'
import { useT } from '@/lib/i18n'
import { LanguageSwitcher } from './LanguageSwitcher'
import { Logo } from './Logo'

const LEGAL_LINKS = [
  ['/privacy', 'privacy'],
  ['/terms', 'terms'],
  ['/contact', 'contact'],
] as const

/**
 * Site footer. The top row is about Tools (copyright, guides, legal links, promises); the bottom
 * row says who's behind it, "A product of JGB Solutions", like "from Meta" under Meta's apps,
 * with links to JGB Solutions' other products (list shared by all of them, see @jgb/core/jgb-products).
 */
export function Footer() {
  const t = useT()
  return (
    <footer className="z-50 mt-auto w-full border-t border-white/10">
      <div className="container mx-auto flex max-w-7xl flex-col items-center justify-between gap-4 px-6 py-8 text-sm font-medium text-slate-300 md:flex-row md:px-8">
        <p className="text-center md:text-left">
          © <span suppressHydrationWarning>{new Date().getFullYear()}</span> {SITE.name}
          {' · '}
          <Link to="/guides" className="font-semibold text-white underline-offset-4 hover:underline">
            {t('site.nav.guides')}
          </Link>
        </p>
        <nav aria-label={t('site.footer.legal')}>
          <ul className="flex items-center gap-4">
            {LEGAL_LINKS.map(([to, label]) => (
              <li key={to}>
                <Link to={to} className="text-slate-300 underline-offset-4 hover:text-white hover:underline">
                  {t(`site.nav.${label}`)}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
        <ul className="flex items-center gap-3 sm:gap-6" aria-label={t('site.footer.promises')}>
          {[t('site.footer.noSignUp'), t('site.footer.free')].map((promise, i) => (
            <li key={promise} className="flex items-center gap-3 sm:gap-6">
              {i > 0 && (
                <span aria-hidden="true" className="text-slate-500">
                  •
                </span>
              )}
              {promise}
            </li>
          ))}
        </ul>
      </div>

      <div className="border-t border-white/5 px-6 py-3 text-sm md:px-8">
        <LanguageSwitcher />
      </div>

      <div className="border-t border-white/5 px-6 pb-6 md:px-8">
        {/* Framed on three sides, hanging from the line above, apart from "A product of" below. */}
        <nav
          aria-label={t('site.footer.more')}
          className="mx-auto mb-10 max-w-4xl rounded-b-2xl border-x border-b border-white/10 px-4 pt-8 pb-8 sm:px-6"
        >
          <h2 className="mb-6 text-center text-[11px] font-semibold uppercase tracking-[0.2em] text-slate-400">{t('site.footer.more')}</h2>
          {/* One column per kind of product, each product as its icon and name. */}
          <div className="grid grid-cols-2 gap-x-4 gap-y-8 sm:grid-cols-4 sm:gap-x-8">
            {byCategory(otherJgbProducts('jgb-tools')).map(({ category, products }) => (
              <div key={category}>
                <h3 className="mb-3 text-xs font-semibold text-slate-400">{category}</h3>
                <ul className="space-y-3">
                  {products.map((product) => {
                    const icon = iconPath(product)
                    return (
                      <li key={product.id}>
                        <a
                          href={product.url}
                          target="_blank"
                          rel="noopener"
                          title={product.tagline}
                          className="group inline-flex items-center gap-2 text-sm font-semibold text-slate-200 hover:text-white"
                        >
                          {icon ? (
                            <img src={icon} alt="" width={20} height={20} loading="lazy" className="size-5 shrink-0 rounded" />
                          ) : (
                            <span aria-hidden="true" className="size-5 shrink-0 rounded bg-white/10" />
                          )}
                          {product.name}
                        </a>
                      </li>
                    )
                  })}
                </ul>
              </div>
            ))}
          </div>
        </nav>
        <a
          href={SITE.builder.url}
          target="_blank"
          rel="noopener"
          aria-label={t('site.footer.productOfName', { name: SITE.builder.name })}
          className="group mx-auto flex w-fit flex-col items-center gap-2 transition-opacity hover:opacity-90"
        >
          <span className="text-[11px] font-semibold uppercase tracking-[0.2em] text-slate-400 group-hover:text-slate-300">
            {t('site.footer.productOf')}
          </span>
          <Logo word="SOLUTIONS" className="h-6 w-auto" />
        </a>
      </div>
    </footer>
  )
}
