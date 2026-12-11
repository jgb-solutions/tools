import { Link } from '@tanstack/react-router'
import { SITE_UI } from '@/components/thumbnail/sites'
import { THUMBNAIL_PAGE_LIST } from '@/lib/thumbnail-pages'
import type { ThumbnailSite } from '@jgb/core/thumbnail-sites'

/** Links to every site's own Thumbnail page (they're prerendered from these links, so keep it on /thumbnail). */
export function SiteLinks({ current }: { current: ThumbnailSite | null }) {
  return (
    <nav aria-label="Thumbnail downloader by site" className="mx-auto mt-10 max-w-4xl">
      <h2 className="mb-4 text-lg font-bold text-white">Thumbnail downloader by site</h2>
      <ul className="grid grid-cols-2 gap-2 sm:grid-cols-3 md:grid-cols-4">
        {THUMBNAIL_PAGE_LIST.map((p) => {
          const ui = SITE_UI[p.site]
          return (
            <li key={p.slug}>
              <Link
                to="/thumbnail/$site"
                params={{ site: p.slug }}
                aria-current={p.site === current ? 'page' : undefined}
                className={`flex items-center gap-2.5 rounded-xl border px-3 py-2.5 text-sm font-semibold transition-colors ${
                  p.site === current ? `${ui.tint} text-white` : 'border-white/10 bg-white/5 text-slate-200 hover:bg-white/10'
                }`}
              >
                <ui.icon className={`shrink-0 ${ui.text}`} aria-hidden="true" />
                <span className="truncate">{ui.name}</span>
              </Link>
            </li>
          )
        })}
      </ul>
    </nav>
  )
}
