# JGB Tools promo video

An ~19-second 1920×1080 motion graphic made with [Remotion](https://www.remotion.dev). It uses the real logo, tool names, colors and taglines from `packages/core`, so it stays in sync when tools change.

This folder is standalone: it is not a Bun workspace, so the website build never installs Remotion.

```bash
bun install
bun run studio   # preview and tweak in the browser
bun run render   # writes out/jgb-tools-promo.mp4
```
