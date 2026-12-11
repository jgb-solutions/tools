import { createFileRoute, notFound, useNavigate } from '@tanstack/react-router'
import { useCallback } from 'react'
import { SiteLinks } from '@/components/thumbnail/SiteLinks'
import { ThumbnailTool } from '@/components/thumbnail/ThumbnailTool'
import { ToolPage } from '@/components/tool/ToolPage'
import { thumbnailPagePath } from '@/lib/thumbnail-pages'
import { thumbnailSiteSeo } from '@/site'
import { VIDEO_ID_RE } from '@jgb/core/youtube'

/** One site's Thumbnail page (/thumbnail/tiktok, /thumbnail/twitter…): the same tool, that site picked. */
export const Route = createFileRoute('/thumbnail_/$site')({
  // Loaded on demand: the pages' copy and the site list stay out of the main bundle every visitor downloads.
  loader: async ({ params }) => {
    const { thumbnailPageBySlug } = await import('@/lib/thumbnail-pages')
    const page = thumbnailPageBySlug(params.site)
    if (!page) throw notFound()
    return page
  },
  head: ({ loaderData, match }) => (loaderData ? thumbnailSiteSeo(loaderData, match.context.i18n.locale) : {}),
  // Shareable on the YouTube page: /thumbnail/youtube?v=<id>
  validateSearch: (s: Record<string, unknown>): { v?: string } => (typeof s.v === 'string' && VIDEO_ID_RE.test(s.v) ? { v: s.v } : {}),
  component: ThumbnailSitePage,
})

function ThumbnailSitePage() {
  const page = Route.useLoaderData()
  const { v } = Route.useSearch()
  const navigate = useNavigate({ from: Route.fullPath })
  const onVideo = useCallback((id: string | null) => navigate({ search: id ? { v: id } : {}, replace: true }), [navigate])
  return (
    <ToolPage tool="youtube" page={{ h1: page.h1, intro: page.intro, path: thumbnailPagePath(page.site) }}>
      {/* key: moving between site pages starts the tool fresh with that site picked. */}
      <ThumbnailTool key={page.site} site={page.site} v={page.site === 'youtube' ? v : undefined} onVideo={onVideo} />
      <SiteLinks current={page.site} />
    </ToolPage>
  )
}
