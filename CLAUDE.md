# Tools — project rules

Free, privacy-friendly tools on the web (`apps/web`) and as an iOS/Android app (`apps/mobile`), sharing logic and branding through `packages/core`. See `README.md` for the layout.

## Architecture picture

`architecture/` holds a one-page picture of how this repo works, shown in the README. Any change to the
architecture (hosting or the deploy path, data stores, services, outside sources, scheduled jobs) updates
the SVG and re-renders the PNG **in the same PR** (steps in `architecture/README.md`).

## The quality bar

Every tool must look, read and work like a professional product, on desktop, phone and in the app, before it ships. "It works" is not done.

## Adding a tool: it ships complete and branded

Follow "Adding a tool" in `apps/web/README.md`. A new tool is not done until it has all of:

1. **Registry entry** in `packages/core/src/tools.ts`: name, description, category, `seoTitle`, `seoDescription`, `ogTagline`, brand `colors`.
2. **Its own share image**: run `bun run og:images` in `apps/web` and check the new `public/og/<slug>.jpg` looks right (logo, tool icon tile in its colors, tagline).
3. **Icon and colors**: web icon + classes in `apps/web/src/tools.ts`, app icon in `apps/mobile/src/tools.ts`, admin color in `apps/web/src/components/admin/palette.ts`.
4. **How-to guide** (web and app wording) in `packages/core/src/tool-guides.ts`, and usage events in `packages/core/src/usage-events.ts`.
5. **Both platforms**: the web page and the app screen, with the same features where the platform allows.
6. **Tests**: unit tests for the logic, an E2E spec, and `src/tool-completeness.test.ts` passing (it fails CI when a tool is missing its share image, guide, events, page or admin color).
7. **Privacy policy**: if the tool sends or stores anything new, update `apps/web/src/routes/privacy.tsx` (the tool table) in the same change.

## Performance

- Everything a route's **config** uses (`validateSearch`, `loader`, `head`, `pendingComponent`) ships in the main bundle every visitor downloads. Keep those imports tiny: no heavy libraries (e.g. `libphonenumber-js`), no admin UI. Only the route's `component` is split out.
- No component library: buttons and form controls (`btn`, `input`, `select`, `textarea`, `checkbox`, `toggle`, `range`) are our own small classes in `apps/web/src/styles/globals.css` (daisyUI was removed; same look, less CSS). Add new shared styles there rather than pulling in a UI kit.
- Analytics (Cloudflare Web Analytics, which never records query strings; not on admin pages), ads and browser error reports run only in the production build (`__PRODUCTION__`: Workers Builds building `main`).
- Error reports: the browser (`src/lib/error-reporting.ts`) and the app send scrubbed reports (`@jgb/core/error-scrub`: no query strings, nothing personal) to the `errors.report` procedure, which writes them to Workers Logs next to the server's own errors. No third-party error service.

## Hosting: Cloudflare Workers

- One Worker (`apps/web/wrangler.jsonc`, Workers Paid) with a D1 database (`DB`). Read the starter's lessons first (github.com/jgb-solutions/starter: `template/base/docs/LESSONS.md` and `template/stack-cloudflare/docs/CLOUDFLARE.md`), and load the `workers-best-practices` / `wrangler` skills in `.claude/skills`.
- **Every public page is prerendered** to static HTML at build time (`vite.config.ts`). Data that differs per visitor (your IP, recent checks) loads in the page through server functions (`useVisitorData`); never put it in a route's `loader`, or it gets baked into the static page. Admin pages and addresses with a query string are rendered per request.
- **The Worker entry** (`src/server.ts`) runs before every page: it removes client copies of our request-info headers and sets the visitor's IP and location from Cloudflare (`src/server/request-info.ts`), serves the prerendered page or the Start handler, then adds a fresh CSP nonce to every page (HTMLRewriter) and the security headers. Static files skip the Worker (`run_worker_first` in `wrangler.jsonc`) and get the fixed headers from the generated `_headers`.
- **Database:** D1 (SQLite), schema in `src/db/schema.ts` (times as `timestamp_ms`, days as `YYYY-MM-DD` text), migrations from `bun run db:generate`, applied with `bun run db:migrate` (remote) / `db:migrate:local`. At most 100 values per query; one writer at a time.
- **Workers rules:** no random values, timers or I/O at module load (create them on first use); scrypt and other memory-heavy work must fit in 128 MB.
- **Secrets** (`ADMIN_PASSWORD_PEPPER`, `IP_HASH_SECRET`) are set from a maintainer's own terminal: `bunx wrangler secret put <NAME>` in `apps/web`. Locally, wrangler reads `.env`; the E2E build never does (`CLOUDFLARE_LOAD_DEV_VARS_FROM_DOT_ENV=false`).
- **Deploys:** Workers Builds deploys `main` on merge (a preview URL per pull request). Never `wrangler deploy` by hand.

## Server side: server functions for the website, oRPC for the logic and the app

We use **oRPC v2** because the app needs a typed client (load the `orpc` and `orpc-contract` skills in `.claude/skills` first). It doesn't replace server functions: **the website calls TanStack Start server functions**, and **each server function calls the matching oRPC procedure in-process** (no HTTP request), so the website and the app run exactly the same logic, limits and errors. The app calls the same procedures over `/api/rpc`. No REST endpoints.

- **Logic lives in services** (`apps/web/src/server/*.server.ts`, `admin/`): plain functions that take a `RequestScope` (headers, response headers for cookies, IP) and input, and return data. No framework globals in them.
- **The contract** (`packages/core/src/rpc/contract.ts`, contract-first) lists the tool procedures with zod schemas from `packages/core/src/api.ts`; always declare `.output`. Once the app is released, never change or remove a procedure: add new ones.
- **The router** (`apps/web/src/server/rpc/router.ts`): `toolsRouter` implements the contract; `router` adds the website-only `admin` procedures (`rpc/admin.ts`, behind a session middleware), which are never served over HTTP. Handlers only call services.
- **Rate limits** are oRPC's `ratelimit()` middleware per procedure with our D1-backed limiter (`src/server/rate-limit.ts`); being limited is a typed `TOO_MANY_REQUESTS` error (`rateLimitedFor` in `@jgb/core/rpc/errors` turns it into seconds). Don't add rate limiting anywhere else.
- **Website:** pages and loaders call server functions (`src/server/tools.functions.ts`, `admin.functions.ts`). Each is one line: a type-only validator (the procedure validates) and `rpc.<procedure>(data)`, where `rpc` (`src/server/rpc/client.server.ts`) is oRPC's in-process client with this request's headers, IP and cookies. Typed oRPC errors reach the browser as `ORPCError`s through the serialization adapter in `src/start.ts`. Unexpected errors are logged (Workers Logs) from the client's interceptor.
- **App and tests:** `createRpcClient` from `@jgb/core/rpc/client`, over `/api/rpc` (`src/routes/api/rpc.$.ts`, tools only) with oRPC's request/response headers and rate-limit plugins; unexpected errors are logged from its `onError` interceptor.
- New procedure: schema in `api.ts`, contract entry, service, router handler, server function (if the website needs it), E2E test through `createRpcClient` (`e2e/rpc.spec.ts`).

## Security

- Production responses carry security headers. The fixed ones (frame protection, nosniff, referrer and permissions policies) are in `apps/web/security-headers.ts`, added by the Worker (`src/server.ts`) and, for static files, by the generated `_headers`. The Content-Security-Policy is a **strict nonce policy** (the only kind Google supports for AdSense): the Worker writes a fresh nonce into every script tag of every page (prerendered or not) and sends the matching header. Scripts those load are trusted through 'strict-dynamic'; never add inline scripts that bypass the router. Non-page responses get `default-src 'none'`.
- Images, frames and connections from other https sites are allowed (ads need them); scripts are not, except when loaded by our own nonced code.
- Server functions only accept calls from our own pages (Start's CSRF middleware, in `src/start.ts`). `/api/rpc` refuses browsers calling from another site (`Sec-Fetch-Site: cross-site`); the device cookie is `SameSite=Lax` and the admin cookie `Strict`.
- The E2E suite fails on any CSP violation, so run it after adding anything that loads from another site.

## Search engines

- Google: sitemap (`/sitemap.xml`) and Search Console. Bing (also behind DuckDuckGo, Yahoo, Ecosia, Copilot): Bing Webmaster Tools, plus IndexNow, which Workers Builds runs after each production deploy (part of its deploy command: `bun run indexnow` in `apps/web`; key file in `public/`). New pages only need to be in the sitemap: add them to `SITEMAP_PAGES` in `apps/web/src/lib/sitemap.ts`, and bump a page's `lastmod` date when its content changes. Every page but the homepage gets breadcrumbs (JSON-LD) from `site.ts`.

## Ads

- Google AdSense (approved for jgb.solutions and its subdomains). Every content page gets at least 2 ads, 3 where it's long enough. Today: **3 per tool page** (in the shared `ToolPage` frame: after the tool and its FAQ, after "How to use" and share, after "More free tools"), **2 on the homepage** (a full-width row after the first four tools, and after the grid), **3 on the guides** (after the 2nd and 5th guide, and at the end). All through `<AdSlot>` (`src/components/AdSlot.tsx`): labelled "Advertisement", size reserved in advance (full column width, 280 px tall on phones, 250 px from sm), script loaded after the first interaction and when idle, one request per slot, production build only. Never next to a tool's inputs, outputs or buttons (`e2e/ads.spec.ts` checks it). No ads on legal, contact, sign-in, admin or error pages. The app shows AdMob ads (`apps/mobile/src/lib/ads.ts`): Google's consent form first, a banner on the home screen and well below each tool, and an interstitial when a tool opens (never in the first minute, at most once every 5 minutes, every third tool); real ids only in the EAS production environment, test ids everywhere else.
- Consent for EEA/UK/Swiss visitors is Google's own consent message, configured in AdSense; it ships with the AdSense script, so there is no consent code in the repo (the website; the app's is in src/lib/ads.ts).
- Ad unit IDs live in `SITE.adsense` (`src/site.ts`); every slot uses `displaySlot` today. The privacy policy's Ads section must match what the ads do.

## Branding

- The product is called Tools. The logo is the wrench mark with TOOLS (brand.ts); never redraw it by hand. 'by JGB Solutions' stays in the footer and the legal pages as the company behind it.
- **Other JGB products:** the footer's "More from JGB Solutions" row comes from the shared products list, published at https://jgb.solutions/products.json. `bun run build` refreshes the copy in `packages/core/src/jgb-products.json` first, keeping the last copy if the feed is down. To add or change a product, edit the list on the jgb.solutions website, not here.
- Colors: JGB orange `#F7961D`, ink `#050708`, site background `#020617`. "TOOLS" is Saira Medium (as outlines in `brand.ts`).
- After changing the logo: `bun run brand:assets` and `bun run og:images` in `apps/web`, `bun run icons` in `apps/mobile`.

## Workflow

- One branch per feature list, off a fresh `main`. Commit and push only when asked. PRs are merged with merge commits once CI, the Workers Builds preview and GitGuardian are green; then return to `main` and pull. Keep old branches.
- Never commit `.env` files or secrets. Test against the local D1 database (`bun run db:seed-demo`, then `bun run dev:demo`), never production.
- Before calling something done: lint, typecheck, unit tests, `check:unused`, `format:check`, build and E2E (`bun run …` from the root).
- **Bun is the toolchain, not the runtime:** unit tests are `bun test` (import from `bun:test`; `src/server/test-env.ts` stands in for `vi.stubEnv`), types `bun check`, formatting `bun fmt` (reads `.prettierrc`). Vite stays for TanStack Start. The site runs on Workers, so `Bun.*` APIs never go in site code; `bun-test.d.ts` loads only the `bun:test` types.
