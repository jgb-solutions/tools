# Tools brand assets

Generated from the logo in `packages/core/src/brand.ts` by `bun run brand:assets` (in `apps/web`).
Don't edit these files by hand: change the logo or the generator, then re-run it.

## Colours and type

| Name   | Hex       | Use                                         |
| ------ | --------- | ------------------------------------------- |
| Orange | `#F7961D` | The wrench, accents                         |
| Ink    | `#050708` | TOOLS on light backgrounds, the icon's tile |
| Night  | `#020617` | Dark backgrounds (banners, splash screens)  |

The mark is a wrench, drawn as geometry in `brand.ts`. "TOOLS" is Saira Medium (OFL), converted
to outlines, so the logo needs no font. JGB Solutions, the company behind Tools, keeps its own logo.

## Files

| File                                                | Size      | Where it goes                                                             |
| --------------------------------------------------- | --------- | ------------------------------------------------------------------------- |
| `profile-400.png`                                   | 400×400   | Profile picture: LinkedIn page logo, X, Facebook                          |
| `profile-1080.png`                                  | 1080×1080 | Profile picture where a larger one is asked (Instagram, YouTube, Threads) |
| `linkedin-banner-1128x191.png`                      | 2256×382  | LinkedIn page banner (1128×191 at 2×, for sharpness)                      |
| `x-header-1500x500.png`                             | 1500×500  | X header                                                                  |
| `facebook-cover-1640x624.png`                       | 1640×624  | Facebook page cover                                                       |
| `youtube-banner-2560x1440.png`                      | 2560×1440 | YouTube channel banner (logo inside the 1546×423 safe area)               |
| `share-1200x630.jpg`                                | 1200×630  | Link previews (the homepage's share image, from `bun run og:images`)      |
| `post-1080.png`                                     | 1080×1080 | Square announcement post                                                  |
| `icon.svg`, `icon-1024.png`                         | 1024×1024 | App icon: the orange wrench on an ink tile, rounded corners               |
| `logo-on-dark.*`, `logo-on-light.*`                 | 2000 wide | The wrench and TOOLS on one line (press, partners)                        |
| `logo-stacked-on-dark.*`, `logo-stacked-on-light.*` | 2000 wide | TOOLS centred under the wrench                                            |
| `logo-mark-on-dark.*`, `logo-mark-on-light.*`       | 2000 wide | The wrench alone, for small square spaces                                 |

"on-dark" files have a white TOOLS for dark backgrounds; "on-light" files use ink. The PNG logos
have transparent backgrounds.
