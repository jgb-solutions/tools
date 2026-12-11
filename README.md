# Tools

Free, privacy-friendly tools — no personal tracking, no sign-up required — on the web at **https://tools.jgb.solutions** and as an iOS/Android app.

## How it works

![How Tools works](architecture/jgb-tools-architecture.png)

The source and how to update it: [architecture/](architecture/README.md).

| Tool                                                                                     | Web | App |
| ---------------------------------------------------------------------------------------- | --- | --- |
| Text Anyone — chat on WhatsApp, Telegram, Signal, SMS or Viber without saving the number | ✓   | ✓   |
| Is It Down? — check if a site is down for everyone                                       | ✓   | ✓   |
| QR Code Generator — links, Wi-Fi, WhatsApp, email, phone, contacts                       | ✓   | ✓   |
| Thumbnail — YouTube, TikTok, Vimeo, X, Pinterest and more (YouTube only in the app)      | ✓   | ✓   |
| Password Generator — passwords and passphrases                                           | ✓   | ✓   |
| What's My IP                                                                             | ✓   | ✓   |
| Image Compressor — on-device, JPEG/WebP/PNG, ZIP                                         | ✓   | ✓   |
| Link Preview Checker — WhatsApp, Facebook, X, LinkedIn, Google                           | ✓   | ✓   |

## Monorepo

A [Turborepo](https://turborepo.com) with Bun workspaces:

```
apps/
├── web/        # Website, admin panel and API (TanStack Start on Cloudflare Workers)  → apps/web/README.md
└── mobile/     # iOS/Android app (Expo SDK 57, Expo Router)                  → apps/mobile/README.md
packages/
└── core/       # Shared by both: tool registry, guides, API types and pure tool logic (unit-tested)
```

`@jgb/core` is plain TypeScript (no build step) imported as `@jgb/core/<module>`:

| Module                                                                                                                                         | What                                                                                        |
| ---------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------- |
| `tools`                                                                                                                                        | Tool registry: names, descriptions, SEO copy, categories, brand colors                      |
| `tool-guides`                                                                                                                                  | "How to use it" steps and tips (`guideFor(id, 'web' \| 'app')`)                             |
| `tool-filter`                                                                                                                                  | Homepage search + category filter                                                           |
| `usage-events`                                                                                                                                 | Every anonymous usage event either app may count                                            |
| `api`, `rpc/contract`, `rpc/client`, `rpc/errors`                                                                                              | zod schemas of the server-backed tools, the oRPC contract and the typed client (`/api/rpc`) |
| `password`, `qr-payloads`, `messenger-links`, `phone-input`, `countries`, `youtube`, `link-meta`, `image-compress`, `user-agent`, `geo-format` | Tool logic                                                                                  |

## Getting started

Requires Bun 1.x. React and React Native versions are pinned to what Expo SDK 57 supports, so the whole repo uses a single React (19.2.3).

```bash
bun install               # once, from the repository root
bun run dev               # website on http://localhost:3000
bun run dev:mobile        # Expo dev server — press i for the iOS simulator, a for Android
```

Everything else runs through Turborepo from the root (each task runs in every workspace that has it):

```bash
bun run lint              # ESLint (web) + expo lint (mobile)
bun run typecheck         # web, mobile, core
bun run test              # Vitest (web, core)
bun run check:unused      # knip (web)
bun run build             # production build of the website
bun run test:e2e          # Playwright end-to-end tests (website + API)
bun run format            # Prettier for the whole repo (CI runs format:check)
```

## Deployment

- **Website**: Cloudflare Workers, deployed by Workers Builds when `main` changes (details in [apps/web/README.md](apps/web/README.md#deployment)).
- **App**: EAS Build / Submit (see [apps/mobile/README.md](apps/mobile/README.md)). The app talks to the website's public API, so API changes must be deployed before an app release that needs them.

---

Built by [JGB Solutions](https://jgb.solutions).
