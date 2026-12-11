# Tools architecture

![How Tools works](jgb-tools-architecture.png)

A one-page, comic-style map of how Tools runs: who uses it, Cloudflare, the Worker and its D1 database, outside fetches, shipping a change, the browser-only helpers and the real limits. Redrawn on 2026-12-07 (thumbnail sites added 2026-12-08) from this repo's main branch (sources are in the picture's footer). When the
setup changes, update the SVG, then render the PNG again.

- `jgb-tools-architecture.svg`: the source (hand-written SVG, edit this one).
- `jgb-tools-architecture.png`: the picture, rendered from the SVG.

## Render the PNG (macOS)

Quick Look renders SVGs as squares, so render a centered square copy, then crop it. Run from the repo root:

```bash
T=$(mktemp -d)
sed 's/viewBox="0 0 1600 1240" width="1600" height="1240"/viewBox="0 -180 1600 1600" width="1600" height="1600"/' architecture/jgb-tools-architecture.svg > $T/render.svg
qlmanage -t -s 3200 -o $T $T/render.svg >/dev/null
cp $T/render.svg.png architecture/jgb-tools-architecture.png
sips -c 2480 3200 architecture/jgb-tools-architecture.png >/dev/null && sips -Z 2400 architecture/jgb-tools-architecture.png >/dev/null
```

Then open the PNG and check that no text overflows its box, arrows point the right way and nothing is cut off.
The fonts are Chalkboard SE (macOS), with Comic Sans MS as the fallback.
