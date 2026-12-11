# Tools — mobile app (`apps/mobile`)

The iOS/Android app: the same eight tools as the website, built with Expo SDK 57 and Expo Router. Screens live at the same paths as the website (`/text`, `/qr`, `/link-preview`, …) and share the tool registry, guides and tool logic through [`@jgb/core`](../../packages/core).

## Run it

```bash
bun install                       # from the repository root
bun run start                     # in apps/mobile — then i (iOS simulator) or a (Android), or scan with Expo Go
```

By default the app uses the live API at `https://tools.jgb.solutions`. To use a local website instead:

```bash
EXPO_PUBLIC_API_URL=http://localhost:3000 bun run start
```

Everything used is included in Expo Go, so no development build is needed while developing.

## Navigation

A native app, not a website: a **bottom tab bar** with **Tools** (search + all tools by category), **Guides** and **About** (support, privacy, terms, website, "A product of JGB Solutions"). Each tool opens on top with a native header (title, back, swipe back) and a **?** button that opens its guide as a bottom sheet. Policy pages open in the in-app browser.

To run it on a phone, the phone and the Mac must be on the same network. If the Mac is also on Ethernet, start Expo on the Wi-Fi address, e.g. `REACT_NATIVE_PACKAGER_HOSTNAME=192.168.68.55 bun run start`.

## How the tools work on the phone

| Tool               | Runs                             | Notes                                                                                              |
| ------------------ | -------------------------------- | -------------------------------------------------------------------------------------------------- |
| Text Anyone        | On the device                    | Opens the messaging app with `Linking`; recent numbers in AsyncStorage                             |
| Is It Down?        | Server (`rpc.isItDown.check`)    | Recent checks kept on the phone                                                                    |
| QR Code Generator  | On the device                    | `qrcode` → SVG (`react-native-svg`); PNG via `react-native-view-shot`, shared with the share sheet |
| YouTube Thumbnails | On the device                    | Images straight from YouTube; saved via the share sheet ("Save Image")                             |
| Password Generator | On the device                    | `expo-crypto` provides `crypto.getRandomValues` (see `src/polyfills.ts`)                           |
| What's My IP       | Server (`rpc.myIp.get`)          | Device details from `expo-device` / `expo-localization`                                            |
| Image Compressor   | On the device                    | `expo-image-picker` (original HEIC/JPEG) → `expo-image-manipulator` → share; ZIP with `fflate`     |
| Link Preview       | Server (`rpc.linkPreview.check`) | Mock previews drawn natively; recent links on the phone                                            |

The server is called through the typed oRPC client from `@jgb/core/rpc/client` (`src/lib/api.ts`), checked against the shared contract. Usage is counted anonymously through `rpc.usage.track`, with the same events as the website. Saving goes through the system share sheet ("Save Image", "Save to Files"), so the app never asks for full photo-library access.

## Structure

```
index.ts                 # Entry: polyfills (URL, crypto) then expo-router
src/
├── app/                 # Screens (Expo Router): (main)/ tabs (index, guides, about), guide/[tool] (sheet), one file per tool
├── components/          # ToolScreen frame, List (grouped rows), Logo, ToolIcon, ui kit, CountrySheet,
│                        #   PlatformPreviews
├── lib/                 # api (fetch + track), storage (recent lists), share, time, links (in-app browser, email)
├── theme.ts             # Colors, radii, type — the website's dark palette
└── tools.ts             # @jgb/core/tools + an icon per tool
scripts/generate-icons.ts  # bun run icons → assets/*.png (app icon, adaptive icon, splash)
```

## Checks

```bash
bun run lint         # expo lint
bun run typecheck    # tsc
bunx expo-doctor     # config + dependency versions
```

## Releasing

Use EAS (`bunx eas-cli build`, `bunx eas-cli submit`). The bundle identifier / package is `solutions.jgb.tools`. You'll need an Expo account plus Apple and Google developer accounts. Once the app is linked, `eas init` adds the project ID to `app.json`.
