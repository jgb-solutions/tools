import { createFileRoute, Link, notFound, Outlet } from '@tanstack/react-router'
import { PageTitle } from '@/components/admin/ui'
import { ToolPageLink } from '@/components/admin/ToolPageLink'
import { toolPages } from '@/components/admin/tool-pages'
import { TOOL_COLORS } from '@/components/admin/palette'
import { toolBySlug } from '@/tools'

/** Layout for /admin/tools/<slug>/…: tool header + tabs for the tool's admin pages. */
export const Route = createFileRoute('/admin/tools/$tool')({
  beforeLoad: ({ params }) => {
    if (!toolBySlug(params.tool)) throw notFound()
  },
  component: ToolLayout,
  notFoundComponent: () => (
    <div className="py-20 text-center">
      <h1 className="text-xl font-bold text-white">Unknown tool</h1>
      <Link to="/admin" className="mt-4 inline-block text-sky-300 hover:underline">
        Back to overview
      </Link>
    </div>
  ),
})

function ToolLayout() {
  const { tool: slug } = Route.useParams()
  const tool = toolBySlug(slug)!
  const pages = toolPages(tool)

  return (
    <>
      <PageTitle
        eyebrow="Tools"
        title={tool.name}
        subtitle={tool.description}
        icon={tool.icon}
        accent={TOOL_COLORS[tool.id]}
        actions={
          <a href={tool.path} target="_blank" rel="noreferrer" className="text-sm font-semibold text-sky-300 hover:underline">
            Open tool ↗
          </a>
        }
      />
      {pages.length > 1 && (
        <nav aria-label={`${tool.name} pages`} className="-mt-2 mb-6 flex gap-1 overflow-x-auto border-b border-white/10">
          {pages.map((p) => (
            <ToolPageLink
              key={p.segment}
              slug={slug}
              segment={p.segment}
              className="flex items-center gap-2 whitespace-nowrap border-b-2 border-transparent px-4 py-2.5 text-sm font-semibold text-slate-300 hover:text-white"
              activeClassName="!border-white !text-white"
            >
              <p.icon className="text-xs" aria-hidden="true" />
              {p.label}
            </ToolPageLink>
          ))}
        </nav>
      )}
      <Outlet />
    </>
  )
}
