import { Link } from '@tanstack/react-router'
import { FaChevronRight } from 'react-icons/fa'
import { TOOLS, type Tool } from '@/tools'
import { needsFullLoad } from '@/lib/full-load'

/**
 * "Try another tool" section for the bottom of every tool page. Built from the tool registry, so
 * new tools appear automatically; the current tool is left out.
 */
export function MoreTools({ current }: { current: Tool['id'] }) {
  const others = TOOLS.filter((t) => t.id !== current)
  if (others.length === 0) return null

  return (
    <section aria-labelledby="more-tools-heading" className="mx-auto mt-10 max-w-6xl border-t border-white/10 pt-8">
      <div className="mb-4 flex items-end justify-between gap-4">
        <div>
          <h2 id="more-tools-heading" className="text-xl md:text-2xl font-bold text-white">
            More free tools
          </h2>
          <p className="mt-1 text-sm text-slate-300">Simple, private, no sign-up required.</p>
        </div>
        <Link to="/" className="shrink-0 text-sm font-semibold text-slate-200 hover:text-white">
          All tools →
        </Link>
      </div>

      <ul className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
        {others.map((tool) => (
          <li key={tool.id}>
            <Link
              to={tool.path}
              reloadDocument={needsFullLoad(tool.path)}
              className={`group flex h-full items-center gap-3 rounded-2xl border border-white/10 bg-slate-900/70 p-3 transition-colors hover:bg-slate-900 ${tool.cardHover}`}
            >
              <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl shadow-lg ${tool.iconBg}`}>
                <tool.icon className="text-base text-white" aria-hidden="true" />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block truncate font-bold text-white">{tool.name}</span>
                <span className="line-clamp-1 block text-sm text-slate-300">{tool.description}</span>
              </span>
              <FaChevronRight
                className="shrink-0 text-xs text-slate-500 transition-transform group-hover:translate-x-0.5 group-hover:text-white"
                aria-hidden="true"
              />
            </Link>
          </li>
        ))}
      </ul>
    </section>
  )
}
