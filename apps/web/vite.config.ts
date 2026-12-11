import { defineConfig, type Plugin } from 'vite'
import { cloudflare } from '@cloudflare/vite-plugin'
import { tanstackStart } from '@tanstack/react-start/plugin/vite'
import tailwindcss from '@tailwindcss/vite'
import viteReact from '@vitejs/plugin-react'
import { fileURLToPath, URL } from 'node:url'
import { e2eAccessServerEnv } from './e2e/access'
import { E2E_WORKER_VARS } from './e2e/env'
import { securityHeaders } from './security-headers'

/**
 * Static files (scripts, images, icons) are served without running the Worker, so they get the
 * security headers from a `_headers` file that Cloudflare applies to static assets, written from
 * the same list the Worker uses.
 */
function staticAssetHeaders(): Plugin {
  return {
    name: 'jgb:static-asset-headers',
    applyToEnvironment: (env) => env.name === 'client',
    generateBundle() {
      const lines = Object.entries(securityHeaders).map(([name, value]) => `  ${name}: ${value}`)
      // Files in /assets have a content hash in their name, so a browser can keep them for a year
      // without asking again (the default, max-age=0, revalidates every file on every page view).
      const immutable = ['/assets/*', '  Cache-Control: public, max-age=31536000, immutable']
      this.emitFile({ type: 'asset', fileName: '_headers', source: ['/*', ...lines, '', ...immutable, ''].join('\n') })
    },
  }
}

/** Pages that are not prerendered: the admin (signed-in, per request) and server-only routes. */
const DYNAMIC = /^\/(admin|api|sitemap\.xml)(\/|$)/

export default defineConfig(({ command, isPreview }) => ({
  plugins: [
    // Runs the app in workerd (the Workers runtime) in dev, preview and the E2E tests, with the
    // local D1 database from wrangler.jsonc.
    cloudflare({
      viteEnvironment: { name: 'ssr' },
      persistState: process.env.E2E ? { path: '.wrangler/e2e' } : true,
      // A test build can never replace the real Worker: if someone runs `wrangler deploy` with it
      // still in dist/, it becomes a separate Worker with no domains and no workers.dev address.
      // Its test-only settings (fake location, the local target host, throwaway secrets) are vars.
      // A function, because the object form merges lists (routes) instead of replacing them.
      config: (config) => {
        // The dev server serves the app's modules itself: no Worker in front of them (and no
        // prerendered pages or CSP to handle in dev).
        if (command === 'serve' && !isPreview && config.assets) config.assets.run_worker_first = false
        if (process.env.E2E) {
          config.name = `${config.name}-e2e-build`
          config.routes = []
          config.workers_dev = false
          config.preview_urls = false
          // The E2E Worker trusts only this run's throwaway Access key (e2e/access.ts), never the real team.
          config.vars = { ...config.vars, ...E2E_WORKER_VARS, ...e2eAccessServerEnv() }
        }
      },
    }),
    tailwindcss(),
    tanstackStart({
      // Every public page is built ahead of time as static HTML (served from Workers static assets,
      // with a fresh CSP nonce added by src/server.ts). Data that changes per visitor loads in the
      // page through server functions.
      prerender: {
        enabled: true,
        crawlLinks: true,
        // /is-it-down.html (served at /is-it-down), not /is-it-down/index.html, which static
        // assets would serve at /is-it-down/ and redirect to.
        autoSubfolderIndex: false,
        failOnError: true,
        // Addresses with a query string (the sidebar's /?category=… links) are rendered per request:
        // a crawled /?category=web would otherwise be built as the home page itself.
        filter: (page) => !DYNAMIC.test(page.path) && !page.path.includes('?'),
      },
    }),
    viteReact(),
    staticAssetHeaders(),
  ],

  // Build-time flags (types/build-flags.d.ts). Production = Workers Builds building `main` (branch
  // previews and E2E builds show no ads and send no analytics or error reports).
  define: {
    __PRODUCTION__: JSON.stringify(!process.env.E2E && process.env.WORKERS_CI_BRANCH === 'main'),
    __CF_ANALYTICS_TOKEN__: JSON.stringify(process.env.CF_ANALYTICS_TOKEN ?? ''),
    __RELEASE__: JSON.stringify(process.env.WORKERS_CI_COMMIT_SHA ?? ''),
  },

  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
      // The proofreader's .wasm, which harper.js doesn't list in its exports; imported with `?url`
      // so it's copied to /assets with a content hash (src/lib/proofreader/start-worker.ts).
      'harper-wasm': fileURLToPath(new URL('.', import.meta.resolve('harper.js'))),
    },
  },

  // Dev only: pre-bundle every dependency the app uses at startup, so Vite doesn't re-optimize
  // mid-session (504 "Outdated Optimize Dep", a cause of flaky end-to-end tests).
  optimizeDeps: {
    entries: ['src/routes/**/*.tsx', 'src/components/**/*.tsx'],
  },

  // Don't reload the dev server for files the app or the tests write.
  server: {
    watch: {
      ignored: ['**/.wrangler/**', '**/test-results/**', '**/playwright-report/**', '**/blob-report/**', '**/dist/**'],
    },
  },
}))
