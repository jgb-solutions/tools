import { createFileRoute, useNavigate } from '@tanstack/react-router'
import { useCallback } from 'react'
import { SiteLinks } from '@/components/thumbnail/SiteLinks'
import { ThumbnailTool } from '@/components/thumbnail/ThumbnailTool'
import { ToolPage } from '@/components/tool/ToolPage'
import { toolSeo } from '@/site'
import { VIDEO_ID_RE } from '@jgb/core/youtube'

export const Route = createFileRoute('/thumbnail')({
  head: ({ match }) => toolSeo('youtube', match.context.i18n.locale),
  // Shareable: /thumbnail?v=<YouTube id>
  validateSearch: (s: Record<string, unknown>): { v?: string } => (typeof s.v === 'string' && VIDEO_ID_RE.test(s.v) ? { v: s.v } : {}),
  component: ThumbnailPage,
})

function ThumbnailPage() {
  const { v } = Route.useSearch()
  const navigate = useNavigate({ from: Route.fullPath })
  const onVideo = useCallback((id: string | null) => navigate({ search: id ? { v: id } : {}, replace: true }), [navigate])
  return (
    <ToolPage tool="youtube">
      <ThumbnailTool site={null} v={v} onVideo={onVideo} />
      <SiteLinks current={null} />
    </ToolPage>
  )
}
