# Tools — website (`apps/web`)

The website at **https://tools.jgb.solutions**: every tool, the admin panel and the public API the mobile app uses. Part of the [Tools monorepo](../../README.md); shared logic (tool registry, guides, tool logic) lives in [`packages/core`](../../packages/core).

## Tools

### Text Anyone (`/text`)

Start a chat on WhatsApp, Telegram, Signal, SMS or Viber without saving the number as a contact.

- Searchable country picker (by name, ISO code or `+dial code`), guessed from the browser locale and remembered
- Paste a full international number (`+509…`) and the country is detected automatically
- Live formatting and validation with `libphonenumber-js`
- Optional pre-filled message (WhatsApp and SMS)
- Copy-link button and full keyboard support in the dropdowns
- Recent numbers and preferences are stored **only on the device** (localStorage) — phone numbers never reach the server

### Is It Down? (`/is-it-down`)

Check whether a website is down for everyone or just you.

- Server-side request with a 10s timeout, following up to 5 redirects
- Shows HTTP status, response time and the final URL
- Blocks private, loopback and link-local addresses on every hop (SSRF protection)
- Recent checks are saved server-side for this browser (anonymous device cookie, last 50 kept)
- Global per-domain stats: "Checked 42 times · 98% up · last down 3h ago"

### QR Code Generator (`/qr`)

QR codes for links, text, Wi-Fi, WhatsApp chats, email, phone numbers and contacts (vCard) — generated **on the device**, so nothing (e.g. a Wi-Fi password) is uploaded.

- Live preview; download PNG (256–1024 px) or SVG; copy image
- Colors with a low-contrast / inverted-colors warning; error-correction level
- Pre-fill via URL (`/qr?type=whatsapp&phone=…&msg=…`) — Text Anyone's "QR code for this chat" uses it
- Payload formats (WIFI:, vCard 3.0, mailto:, tel:) live in `src/lib/qr-payloads.ts` with unit tests

### Thumbnail (`/thumbnail`, and `/thumbnail/<site>` per site)

Paste a video or post link to get its thumbnail in every size. Pasting a link picks its site; each site has its own page (`/thumbnail/youtube`, `/thumbnail/tiktok`…, listed in `src/lib/thumbnail-pages.ts`) with its own title, h1, FAQ and JSON-LD. The old `/youtube-thumbnail` address 301s to `/thumbnail/youtube` (`src/server/redirects.ts`).

**Other sites** (TikTok, Vimeo, X, Pinterest, Bluesky, Dailymotion, Loom, Instagram, Facebook…): the link is looked up on our server (Instagram and Facebook: the public page's og:image, read once with our own user agent; a login wall means "not found") (`thumbnail.lookup`, detection in `@jgb/core/thumbnail-sites`), and downloads pass through `thumbnail.image`, since most of those sites don't allow cross-origin saves.

**YouTube** works exactly as before: every size YouTube has — 1280×720 down to 120×90 — with title and channel.

- Sizes a video doesn't have (e.g. no HD for old uploads) are hidden
- Images download straight from YouTube (they allow cross-origin), nothing passes through our server
- **Recent thumbnails** on the right are saved per browser in `tool_state` (anonymous device cookie): video id, title, channel. Clearable anytime; 30 saves/min limit
- Shareable links: `/thumbnail/youtube?v=<id>` (also `/thumbnail?v=<id>`)
- Link parsing lives in `src/lib/youtube.ts` with unit tests

### Password Generator (`/password-generator`)

Random passwords (8–64 characters; upper/lower/numbers/symbols; optional no look-alikes) or passphrases (3–10 words from the 2,048-word BIP-39 list, separator, capitals, a number), with a strength meter and a plain-words crack-time estimate.

- Generated in the browser with `crypto.getRandomValues` (rejection sampling, no modulo bias); nothing is sent or stored — only an anonymous "copied" count
- Logic in `src/lib/password.ts` with unit tests

### What's My IP (`/my-ip`)

The visitor's public IP (IPv4/IPv6), approximate country, region, city and time zone, plus browser, system, language and screen — and a hint when the device's time zone differs from the IP's (VPN/proxy).

- From Cloudflare's data for the connection (`cf-connecting-ip`, `request.cf`), passed on by the Worker (`src/server/request-info.ts`) and loaded by the page once it opens (the page itself is static); **shown to the visitor only, never stored**. `src/server/my-ip.server.ts`
- Dev/E2E: `DEV_FAKE_CITY`, `DEV_FAKE_TIMEZONE`

### Image Compressor (`/image-compressor`)

Drop up to 30 images: re-encode as JPEG, WebP or PNG with a quality slider and an optional max size, see before/after sizes, download each or all as a ZIP.

- Runs entirely in the browser (`createImageBitmap` + canvas, `fflate` for the ZIP); images are never uploaded
- Re-encoding strips EXIF/GPS metadata; orientation is applied first
- Helpers in `src/lib/image-compress.ts` with unit tests

### Link Preview Checker (`/link-preview`)

Enter a URL to see how it will look on WhatsApp, Facebook, X, LinkedIn and Google, with a list of problems (missing og: tags, relative or tiny images, oversized images, long titles…) and every og:/twitter: tag.

- The server fetches the page like a social crawler: SSRF-safe (every redirect hop must be public — `src/server/safe-fetch.ts`, shared with Is It Down), 10 s timeout, first 1 MB of HTML; then the og:image to measure its size and dimensions
- Parsing and checks are pure functions in `src/lib/link-meta.ts` (unit-tested)
- **Recent links** are saved per browser in `tool_state` (URL, title, result). Shareable: `/link-preview?url=…`

## Server API (oRPC, `/api/rpc`)

The server's logic sits behind one **oRPC v2** router (`src/server/rpc/router.ts`). It implements the shared contract (`packages/core/src/rpc/contract.ts`) and adds the website-only admin procedures (`src/server/rpc/admin.ts`, never served over HTTP). Inputs and outputs are zod schemas (`packages/core/src/api.ts`), validated at runtime and typed end to end. Handlers only call the services in `src/server/*.server.ts`.

| Procedure                                  | What                                                                 |
| ------------------------------------------ | -------------------------------------------------------------------- |
| `isItDown.check({ url, remember? })`       | Is It Down result; `remember` saves it to this browser's history     |
| `isItDown.history.list` / `.clear`         | This browser's recent checks (website)                               |
| `linkPreview.check({ url, remember? })`    | Share tags, image check and issues, plus the updated recent list     |
| `linkPreview.recent.list` / `.clear`       | This browser's recent links (website)                                |
| `youtube.recent.list` / `.save` / `.clear` | This browser's recent videos (website)                               |
| `myIp.get`                                 | The caller's IP and approximate location (never stored)              |
| `usage.track({ tool, event, dimension })`  | Only events in `usage-events.ts`                                     |
| `admin.*`                                  | Admin sign-in and data (session required except status/login/logout) |

- **Website:** TanStack Start server functions (`src/server/tools.functions.ts`, `admin.functions.ts`), each calling its procedure in-process through `rpc` (`src/server/rpc/client.server.ts`). oRPC's typed errors (e.g. `TOO_MANY_REQUESTS`) reach the browser as `ORPCError`s via a serialization adapter in `src/start.ts`.
- **App and tests:** `createRpcClient({ origin })` from `@jgb/core/rpc/client`, over `/api/rpc`.
- **Serving:** `src/routes/api/rpc.$.ts` (tools only), with oRPC's request/response headers plugins (cookies, location headers) and rate-limit plugin (`RateLimit-*`, `Retry-After`). Browsers calling from another site get `403`.

## Rate limits

oRPC's `ratelimit()` middleware on each procedure, with a D1-backed limiter (`src/server/rate-limit.ts`, table `rate_limits`) so every server instance shares the counts. IPs are stored only as HMAC hashes (`IP_HASH_SECRET`, falling back to `ADMIN_PASSWORD_PEPPER`). Over the limit, the call fails with a typed `TOO_MANY_REQUESTS` error (with `reset`) and `Retry-After` headers.

| Procedure             | Limit                     | When exceeded                                    |
| --------------------- | ------------------------- | ------------------------------------------------ |
| `isItDown.check`      | 20 / minute and 200 / day | "Slow down" message; nothing is fetched or saved |
| `linkPreview.check`   | 20 / minute and 300 / day | "Slow down" message; nothing is fetched or saved |
| `youtube.recent.save` | 30 / minute               | Lookup works, not saved to the recent list       |
| `usage.track`         | 60 / minute               | Dropped (the client ignores the error)           |
| Admin login           | 5 failures / 15 min       | Login refused                                    |

If the database is unreachable the limiter fails open (the tool keeps working).

## Admin panel (`/admin`)

- **Overview** — KPI tiles with trends vs the previous period, daily tool uses, per-tool totals, top domains, top locations, recent lookups
- **Locations** — tool uses and lookups by country, expandable to region
- **Tools** — every tool lives at `/admin/tools/<slug>/…` (nested routes; `/admin/tools/<slug>` redirects to its Usage page):
  - `text-anyone/usage` — uses by platform per day, open-vs-copy split, locations
  - `is-it-down/usage` — checks by result, "not up" rate, response-time trend, top domains, locations
  - `is-it-down/lookups` — every check (domain, result, time, country · region) with domain search, result / location / period filters and CSV export
  - `is-it-down/domains` and `is-it-down/domains/<domain>` — recently-down and most-checked domains; per-domain uptime, 90-day results, response time, where it was looked up from
- **System** — database status and latency, row counts, and data retention (delete old check history or usage rows)
- **Account** — change password (signs out your other sessions), sign out other sessions

### Admin accounts & setup

Admins live in the `admins` table. Required env var: **`ADMIN_PASSWORD_PEPPER`** (32+ chars, `openssl rand -base64 48`).

1. **First run:** set `ADMIN_USERNAME` + `ADMIN_PASSWORD`. If no admin exists, signing in with them creates the first admin (stored hashed).
2. **After that** those two vars are ignored — remove them from `.env` and the Worker's secrets. The Account page reminds you while they're set.
3. **Change the password** from Account in the dashboard.
4. **Locked out / new pepper?** `bun run admin:password <username> --remote` creates or resets an admin on the live database from the terminal (hidden prompt, hashed on your machine with the pepper in `.env`, which must match the Worker's secret) and signs them out everywhere. Without `--remote` it works on the local dev database.

### Security model

- **Cloudflare Access first.** Access (one-time PIN to the admin's email) guards `/admin` at Cloudflare's edge, and the Worker checks Access's signed token itself (`src/server/access.ts`, `jose`): on every `/admin` page (`src/server.ts`) and in every admin procedure (`src/server/admin-access.ts`, used by `src/server/rpc/admin.ts`). That covers the admin's server functions (`/_serverFn/…`, which the edge rule doesn't match) and the workers.dev and preview addresses (not behind Access). It checks the signature against the team's public keys, the issuer, the audience (`ACCESS_TEAM_DOMAIN` and `ACCESS_AUD`, vars in `wrangler.jsonc`), and the expiry. It fails closed. Only `vite dev` skips it. E2E runs sign tokens with a throwaway key pair per run (`e2e/access.ts`).
  - _TODO: switch to `@jgb-solutions/kit/access` once JGB Tools is on `@orpc/server` 2.0.0-beta.52 or later (the kit's peer requirement) and the kit is older than the minimum release age._
- Passwords: `scrypt(HMAC-SHA256(pepper, password), per-password salt)` at OWASP cost (N=2¹⁴, r=8, p=5: 16 MiB, about the same work as N=2¹⁷, p=1, which needs more memory than a Worker has). A DB leak alone can't be brute-forced without the pepper. **Changing the pepper invalidates every admin password** — reset with the CLI.
- Sessions: random 256-bit token in an `httpOnly`, `SameSite=Strict` cookie (12h); only its SHA-256 is stored in `admin_sessions`, so sign-out and "sign out everywhere" really revoke.
- Brute force: 5 failures per IP per 15 min, counted in the DB (shared by every server instance); IPs stored as peppered hashes. Unknown usernames cost the same as wrong passwords.
- Every admin procedure re-checks the session through the router's `signedIn` middleware (`src/server/rpc/admin.ts`), not just the page guard. `/admin` is `noindex` and disallowed in `robots.txt`.

## Tech stack

- [TanStack Start](https://tanstack.com/start) (React 19, file-based routing, server routes) on Vite, with [oRPC](https://orpc.dev) v2 for the server API
- Tailwind CSS v4, with our own button and form-control classes in `src/styles/globals.css` (no component library)
- Cloudflare Workers (Workers Paid) with static assets for the prerendered pages, D1 (SQLite) + Drizzle ORM, Workers Logs
- Bun as package manager and script runner (the code runs on workerd)
- Vitest, ESLint (flat config + typescript-eslint), TypeScript

Planned: Clerk accounts (cross-device sync, paid tier). Reference notes live in `.agent/skills/`.

## Data & privacy

| What                                       | Where                                                                                                                                                                                                                                                  | Identifies a person?       |
| ------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | -------------------------- |
| Text Anyone numbers & preferences          | Browser localStorage only                                                                                                                                                                                                                              | Never leaves the device    |
| Passwords, compressed images               | Browser only                                                                                                                                                                                                                                           | Never leave the device     |
| Your IP, city and time zone (What's My IP) | Read from the request and shown back; not stored                                                                                                                                                                                                       | Not stored                 |
| YouTube and Link Preview recent lists      | `tool_state` per anonymous device: video id/title/channel; checked URL/title/result                                                                                                                                                                    | No account, no IP          |
| Is It Down check history                   | `site_checks`: domain, result, approximate location (country + region), keyed by an anonymous device id (httpOnly cookie `jgb_device`, set only after the first check). Website only: the app's checks (`remember: false`) keep no history             | No account, no IP, no city |
| Domain stats                               | `domain_stats` — counts per domain                                                                                                                                                                                                                     | No                         |
| Tool usage                                 | `usage_daily` — daily counts per tool/event; `usage_geo_daily` — daily tool uses by country + region. See `@jgb/core/usage-events` for the full list. Page visits: Cloudflare Web Analytics (cookieless, production only, never records query strings) | No device, IP or URL       |

Location comes from Cloudflare's data for the connection (`request.cf`, see `src/server/request-info.ts`): no third-party lookup, and the IP is never stored. In development, set `DEV_FAKE_GEO=US-CA` to try the location UI.

`tool_state` is a generic per-device key/value table (`src/server/tool-state.ts`), used by the YouTube and Link Preview recent lists.
`devices.user_id` is reserved for linking a device to an account later.

See how the app is used:

```bash
bun run usage --remote       # the live database, last 30 days (`bun run usage 7 --remote` for a week)
```

## Development

Requires Bun 1.x. Install from the repository root (`bun install`), then run these in `apps/web`:

```bash
bun run dev         # http://localhost:3000
bun run lint
bun run typecheck
bun run test        # unit tests (Vitest)
bun run test:e2e    # end-to-end tests (Playwright) — first time: bunx playwright install chromium
bun run format      # Prettier (CI runs format:check)
bun run check:unused # unused files, exports and dependencies (knip)
```

### SEO & share images

Each tool's search title, description and share-image tagline live in its `src/tools.ts` entry; `toolSeo()` / `homeSeo()` in `src/site.ts` turn them into the full `<head>`: canonical URL, Open Graph + Twitter large-image cards, and schema.org JSON-LD (`WebApplication` per tool, `WebSite` + `ItemList` on the homepage).

Share images (1200×630 JPEG, ~65 KB — under WhatsApp's preview limit) are generated into `public/og/` and committed:

```bash
bun run og:images   # re-run after adding a tool or changing a name/tagline
```

### Logo

The logo lives as data in `@jgb/core/brand`: the JGB Solutions letters redrawn as vectors, plus "TOOLS" in Saira Medium converted to outlines. `<Logo />` (`src/components/Logo.tsx`) draws it in the header, admin and share images. The icons are generated from it and committed:

```bash
bun run brand:assets   # favicon.svg/.ico, apple-touch-icon, manifest icons, logo.svg
```

The app's icons come from the same data (`bun run icons` in `apps/mobile`).

### End-to-end tests

`bun run test:e2e` builds the app for production (prerendered pages included), serves it in workerd with `vite preview` on a fresh local D1 database in `.wrangler/e2e` (`E2E_TEST_SERVER=1` and the other test vars from `e2e/env.ts`, never your `.env`; see `src/server/test-mode.ts`) and runs Playwright against it: the same code Cloudflare runs. The test build is deleted afterwards so it can never be deployed. A small local server (`e2e/target-server.ts`) is what Is It Down checks, so no internet is needed. Covered:

- Text Anyone, Is It Down (up / down / redirect / refused / SSRF / rate limit / history), QR Code Generator (downloads, validation, Text Anyone hand-off), YouTube thumbnails (YouTube mocked: sizes, missing HD, download, saved recent list, shareable links)
- Password Generator (options, passphrases, clipboard), What's My IP (IPv4/IPv6, fake location, per-visitor results), Image Compressor (compress/resize/convert, per-file + ZIP download, bad files), Link Preview (complete vs bare pages served by the target server, errors, SSRF, recent list, shared links)
- SEO on every page: tag completeness, unique titles/descriptions, share image exists at 1200×630 and < 300 KB, valid JSON-LD, sitemap
- Admin: auth guard, unauthenticated server-function calls, lockout, every section, lookup log + location, CSV export, password change, sign-out
- Accessibility (axe, WCAG A/AA serious+critical) on every public page
- Hydration: a French-locale, Tokyo-time-zone browser must render every page with no React hydration errors
- Phone layouts (`@mobile` tests run on a Pixel 7 viewport)

CI runs the suite on every push and PR and uploads the report + traces on failure.

### Demo data

```bash
bun run db:seed-demo  # 90 days of realistic demo data in the LOCAL D1 database (.wrangler/state; can't reach the real one)
bun run dev:demo      # dev server on it
```

### Database

Cloudflare D1 (SQLite). Locally, `bun run dev` uses a SQLite file under `.wrangler/state` (migrated on start, git-ignored): no setup needed.

```bash
bun run db:generate       # after editing src/db/schema.ts -> new SQL in drizzle/
bun run db:migrate:local  # apply migrations to the local database
bun run db:migrate        # apply migrations to the live database (before merging a schema change)
```

**Prepared statements.** Every query with a fixed shape on a request path is a Drizzle prepared statement, built once per database handle with `preparedFor` (`src/db/prepared.ts`, which lists the rules: placeholders for every varying value, and columns with a default passed explicitly, since a default would be frozen). `getDb()` keeps one Drizzle handle per D1 binding so those statements are reused. Queries with optional filters stay ordinary. `src/server/prepared-queries.test.ts` runs them all through the services on a real SQLite database; `bun scripts/bench-prepared.ts` measures what they save.

## Deployment

Cloudflare Workers, Workers Paid (the `jgb-tools` Worker and D1 database, `wrangler.jsonc`). **Merging to `main` deploys**: Workers Builds builds and deploys it, and uploads a preview version (with its own URL) for every pull request. Never deploy by hand.

- **Workers Builds settings** (dashboard → Workers → jgb-tools → Settings → Builds): root directory `/`, build command `bun run build --filter=@jgb/web`, deploy command `cd apps/web && bunx wrangler deploy && bun run indexnow` (IndexNow tells Bing and others to re-crawl the sitemap after each deploy), non-production branch deploy command `cd apps/web && bunx wrangler versions upload`. Build variable `CF_ANALYTICS_TOKEN`: the Cloudflare Web Analytics site token.
- **Secrets**, from your own terminal in `apps/web`: `bunx wrangler secret put ADMIN_PASSWORD_PEPPER` and `bunx wrangler secret put IP_HASH_SECRET`.
- **Schema changes:** `bun run db:migrate` before merging the change that needs them.
- **Domain:** `tools.jgb.solutions` is a custom domain of the Worker.

## Project structure

```
src/
├── routes/                     # File-based routes (pages)
│   ├── __root.tsx              # HTML shell, default <head>, 404 and error pages
│   ├── index.tsx               # Homepage (cards from src/tools.ts)
│   ├── text.tsx · is-it-down.tsx · qr.tsx · thumbnail.tsx · thumbnail_.$site.tsx   # the tools
│   ├── password-generator.tsx · my-ip.tsx · image-compressor.tsx · link-preview.tsx
│   ├── guides.tsx              # /guides: how to use every tool
│   ├── api/rpc.$.ts            # oRPC handler (/api/rpc) for the mobile app
│   ├── sitemap[.]xml.ts        # /sitemap.xml from src/tools.ts
│   ├── admin.tsx · admin/      # Admin layout + guard, overview, locations, system, account
│   │   └── tools/$tool/        # Per-tool admin pages (usage, lookups, domains, …)
│   └── admin_.login.tsx        # /admin/login (outside the guard)
├── components/
│   ├── tool/                   # ToolPage frame + shared sections (Faq, FeatureGrid, RecentPanel,
│   │                           #   ShareButtons, FieldLabel) + MoreTools
│   ├── text-anyone/            # PlatformPicker, CountryPicker, messenger styles
│   ├── admin/                  # Admin UI kit: charts, stat tiles, nav, palette
│   ├── SiteHeader · Footer · PageLayout · LocalTime (hydration-safe dates)
├── lib/                        # Browser helpers: track, compress-image (canvas), local-store, recent numbers
│                               #   (pure tool logic lives in packages/core and is imported as @jgb/core/…)
├── server/                     # Services (*.server.ts): check-site, youtube, link-preview, my-ip, usage,
│   │                           #   rate limiting, safe-fetch, device, geo, …
│   ├── tools.functions.ts · admin.functions.ts   # the website's server functions (call the router)
│   ├── rpc/                    # oRPC router (tools contract + admin), in-process client, context, errors
│   └── admin/                  # Admin auth (sessions, passwords) + data
├── db/                         # Drizzle schema + getDb() (D1; local SQLite in dev and E2E)
├── site.ts                     # Site URL/name/builder + SEO (toolSeo, homeSeo, JSON-LD)
└── tools.ts                    # Web registry: @jgb/core/tools + icons and Tailwind classes
```

### Adding a tool

Every tool page is wrapped in `<ToolPage tool="…">`, which renders the header, hero, share buttons, "More free tools" and footer from the registry — a new page only writes its own tool UI.

1. **Shared registry** (`packages/core/src/tools.ts`): add the tool to `ToolId`/`ToolPath` and `TOOL_INFO` — name, description, `category`, `seoTitle`, `seoDescription`, `ogTagline`, `colors` (gradient + accent). Add its how-to steps to `packages/core/src/tool-guides.ts` (with `app` wording where the mobile controls differ) and its events to `USAGE_EVENTS` / `TOOL_USE_EVENTS` (`packages/core/src/usage-events.ts`). Pure tool logic goes in `packages/core/src` with unit tests.
2. **Web**: add its icon and classes to `WEB` in `src/tools.ts`, create `src/routes/<path>.tsx` wrapped in `<ToolPage tool="<id>">` with `head: () => toolSeo('<id>')`, call `track('<tool>', '<event>')` (or `recordUsage` on the server), add its admin section in `src/routes/admin/tools/$tool/usage.tsx` and its color to `TOOL_COLORS` (`src/components/admin/palette.ts`), then run `bun run og:images` and check its new share image. `src/tool-completeness.test.ts` fails CI if a tool is missing its share image, guide, usage events, page or admin color. It shows up on the homepage, in "More free tools", the sitemap and the admin automatically.
3. **Server**: put the logic in a service (`src/server/<tool>.server.ts`), with input/output zod schemas in `packages/core/src/api.ts`, a procedure in the contract (`packages/core/src/rpc/contract.ts`), a handler in `src/server/rpc/router.ts` (add `limit(...)` if it costs anything), a server function calling it in `src/server/tools.functions.ts` for the web page, and a test in `e2e/rpc.spec.ts`. Per-browser state: `readToolState` / `writeToolState` (`src/server/tool-state.ts`) keyed by the device id.
4. **Mobile**: add its icon to `ICONS` in `apps/mobile/src/tools.ts` and a screen at `apps/mobile/src/app/<path>.tsx` wrapped in `<ToolScreen tool="<id>">`.
5. **Tests**: an E2E spec, plus the path in `e2e/seo.spec.ts`, `e2e/a11y.spec.ts`, `e2e/admin.spec.ts`, `e2e/guides.spec.ts` and `e2e/text-anyone.spec.ts`.

---

Built by [JGB Solutions](https://jgb.solutions).
