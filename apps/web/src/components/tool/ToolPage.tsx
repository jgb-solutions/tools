import type { ReactNode } from 'react'
import { FaBookOpen } from 'react-icons/fa'
import { AdSlot } from '@/components/AdSlot'
import { Footer } from '@/components/Footer'
import { MoreTools } from '@/components/tool/MoreTools'
import { PageLayout } from '@/components/PageLayout'
import { ShareButtons } from '@/components/ShareButtons'
import { HowToUse } from '@/components/tool/sections'
import { guideFor } from '@jgb/core/tool-guides'
import { absoluteUrl, ogImageUrl } from '@/site'
import { toolById, type Tool } from '@/tools'

/**
 * The frame every tool page shares, inside the persistent shell: a compact header (icon, name, description),
 * the page's own content, "How to use", "More free tools", and the footer. Everything tool-specific
 * comes from the tool's entry in src/tools.ts.
 *
 * Three ads, none next to the tool itself: after the page's content (the tool and its FAQ), after
 * "How to use" and the share buttons, and after "More free tools".
 */
export function ToolPage({
  tool: id,
  page,
  children,
}: {
  tool: Tool['id']
  /** A sub-page of the tool (e.g. /thumbnail/tiktok): its own h1, line under it and share address. */
  page?: { h1: string; intro: string; path: string }
  children: ReactNode
}) {
  const tool = toolById(id)
  return (
    <PageLayout gradientFrom="from-slate-950" gradientVia={tool.theme.pageVia} gradientTo="to-slate-950">
      <main className="w-full flex-1">
        <div className="mx-auto w-full max-w-6xl px-4 py-4 md:px-6 md:py-6">
          <header className="mx-auto mb-4 flex max-w-4xl items-center gap-3.5 md:mb-6 md:gap-4">
            <span className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl shadow-lg md:h-14 md:w-14 ${tool.iconBg}`}>
              <tool.icon className="text-xl text-white md:text-2xl" aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <h1 className="text-2xl font-extrabold tracking-tight text-white md:text-3xl">{page?.h1 ?? tool.name}</h1>
              <p className="text-sm text-slate-300 md:text-base">
                {page?.intro ?? tool.description}{' '}
                <a
                  href="#how-to-use"
                  className={`inline-flex items-center gap-1 whitespace-nowrap font-semibold underline-offset-4 hover:underline ${tool.theme.accent}`}
                >
                  <FaBookOpen className="text-xs" aria-hidden="true" /> How to use it
                </a>
              </p>
            </div>
          </header>
          {children}
          <AdSlot className="mt-12" />
          <div className="mx-auto mt-10 max-w-4xl">
            <HowToUse guide={guideFor(id, 'web')} accent={tool.theme.accent} />
          </div>
          <ShareButtons
            url={absoluteUrl(page?.path ?? tool.path)}
            text={`${page?.h1 ?? tool.name}: ${tool.ogTagline}`}
            image={ogImageUrl(tool.slug)}
          />
          <AdSlot className="mt-10" />
          <MoreTools current={id} />
          <AdSlot className="mt-10" />
        </div>
      </main>
      <Footer />
    </PageLayout>
  )
}
