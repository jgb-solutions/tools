/**
 * Pages that moved, as permanent (301) redirects, in every language. The query string is kept, so a
 * shared /youtube-thumbnail?v=<id> still opens that video.
 *
 * - /youtube-thumbnail → /thumbnail/youtube (2026-12): the YouTube Thumbnail Downloader became
 *   Thumbnail, for many sites; its YouTube page keeps the old title and content.
 */
const MOVED: Record<string, string> = {
  '/youtube-thumbnail': '/thumbnail/youtube',
}

/** The new address for a moved page (same origin, language and query), or null. */
export function movedTo(url: URL): string | null {
  const m = url.pathname.match(/^(\/(?:fr|es))?(\/[^/]+)\/?$/)
  const target = m && MOVED[m[2]]
  return target ? `${url.origin}${m[1] ?? ''}${target}${url.search}` : null
}
