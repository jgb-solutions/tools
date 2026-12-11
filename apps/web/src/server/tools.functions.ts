import type { InferClientInputs } from '@orpc/client'
import { createServerFn } from '@tanstack/react-start'
import { rpc } from './rpc/client.server'

/**
 * The website's server functions for the tools. Each one calls the matching oRPC procedure
 * in-process (the same one the app calls over /api/rpc), so validation, rate limits, logging and
 * errors are defined once, in the router. The validators only type the input: the procedure
 * validates it against its schema right after (a bad input is a typed BAD_REQUEST).
 */
type Input = InferClientInputs<typeof rpc>

// Is It Down?
export const checkSite = createServerFn({ method: 'POST' })
  .validator((data: Input['isItDown']['check']) => data)
  .handler(({ data }) => rpc.isItDown.check(data))
export const getCheckHistory = createServerFn({ method: 'GET' }).handler(() => rpc.isItDown.history.list())
export const clearCheckHistory = createServerFn({ method: 'POST' }).handler(() => rpc.isItDown.history.clear())

// Link Preview
export const checkLinkPreview = createServerFn({ method: 'POST' })
  .validator((data: Input['linkPreview']['check']) => data)
  .handler(({ data }) => rpc.linkPreview.check(data))
export const getRecentLinks = createServerFn({ method: 'GET' }).handler(() => rpc.linkPreview.recent.list())
export const clearRecentLinks = createServerFn({ method: 'POST' }).handler(() => rpc.linkPreview.recent.clear())

// Thumbnail: lookups on every site, and downloads through our server (sites whose images can't be
// saved straight from the browser). The file comes back as a raw Response, so the page reads it as a blob.
export const lookupThumbnail = createServerFn({ method: 'POST' })
  .validator((data: Input['thumbnail']['lookup']) => data)
  .handler(({ data }) => rpc.thumbnail.lookup(data))
export const downloadThumbnail = createServerFn({ method: 'POST' })
  .validator((data: Input['thumbnail']['image']) => data)
  .handler(async ({ data }) => {
    const file = await rpc.thumbnail.image(data)
    return new Response(file, {
      headers: { 'content-type': file.type, 'content-disposition': `attachment; filename="${file.name}"`, 'cache-control': 'no-store' },
    })
  })

// Thumbnail: this browser's Recent list (every site)
export const getRecentThumbnails = createServerFn({ method: 'GET' }).handler(() => rpc.thumbnail.recent.list())
export const saveRecentThumbnail = createServerFn({ method: 'POST' })
  .validator((data: Input['thumbnail']['recent']['save']) => data)
  .handler(({ data }) => rpc.thumbnail.recent.save(data))
export const clearRecentThumbnails = createServerFn({ method: 'POST' }).handler(() => rpc.thumbnail.recent.clear())

// What's My IP
export const getMyIp = createServerFn({ method: 'GET' }).handler(() => rpc.myIp.get())

// Usage counts
export const trackUsage = createServerFn({ method: 'POST' })
  .validator((data: Input['usage']['track']) => data)
  .handler(({ data }) => rpc.usage.track(data))

// Error reports from the browser (src/lib/error-reporting.ts)
export const reportErrors = createServerFn({ method: 'POST' })
  .validator((data: Input['errors']['report']) => data)
  .handler(({ data }) => rpc.errors.report(data))
