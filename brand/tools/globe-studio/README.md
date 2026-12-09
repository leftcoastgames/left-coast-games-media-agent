# Globe Studio

The LCG monogram as a rotating planet, with the SPACE_VECTOR chevron in a
tidally-locked orbit — passes in front, disappears behind, reappears.
One rotation = one orbit = one perfect loop.

## Looping animations (headless)

The canonical loops render headless from `brand/globe-recipe.json` — no browser:

```sh
cd brand/tools/globe-studio
node render-loop.mjs                # 1024px, 60 frames/loop, all colorways
```

Pipeline per colorway: inkscape rasterizes the logo SVG → pure-Node PNG decode
(zlib, no deps) → equirect buffer → `LCG.paintFrame` (identical math to the
browser, glow in-buffer) → pure-Node PNG encode → ffmpeg assembles:

- `brand/animations/globe-<palette>-<variant>.webm` — 1024², VP9 **with alpha**,
  **full fade** (soft glow halo) — for `<video>` embedding; VP9 alpha composites correctly
- `brand/animations/globe-<palette>-<variant>-512.webp` — 512² animated WebP,
  **circle cutout** (hard-edged disc) — for `<img>` embedding: animated-webp
  delta rects erase the constant glow ring in browsers, so the img flavor is
  cut to the disc edge (see the ⚠️ alpha notes below)
- `brand/animations/globe-<palette>-<variant>-white|black.{webm,-512.webp}` —
  **opaque flavors** with full fade: the glow fades into white / black instead
  of transparency, for players and platforms that ignore alpha (the transparent
  webm/webp files are correct — verify them in a browser via `preview.html`)
- `brand/animations/preview.html` — self-contained gallery: every loop ×
  background toggle (checker/dark/white), plus webm `<video>` rows; works from
  `file://` or any http.server
- `brand/exports/globe/globe-<palette>-<variant>-{512,1024}.png` — hero stills
  at the recipe's locked T (full fade)

**16 colorways** = 4 palettes × 4 treatments (`flat`, `outline`, `fillstroke`,
`fullcrt`). Plaques are the **transparent lcg4 SVGs** (ink-mask cut gaps — the
keylines reveal the ground, which is the palette's bg color, reproducing the
button look on the sphere). **fullcrt globes** render the flat plaque clean,
then `LCG.applyCrtPost` applies the tube-face effect (chromatic split,
phosphor bloom, scanlines, vignette) and cuts the disc back out of
transparency — frames are reused from the same palette's flat render.

⚠️ **webp alpha notes:** ffmpeg's `libwebp_anim` at `-q:v < 100` quantizes the
**alpha channel** into macroblocks — alpha-carrying webps must be encoded at
`-q:v 100` (`-lossless 1` is the bulletproof escalation). And even with clean
alpha, **animated-webp delta frames erase the constant glow ring** when a
browser composites the per-frame update rects — that's why the transparent
webp is a **circle cutout** (hard-edged disc, nothing outside for the rects
to erase) while the transparent **webm keeps the full fade** (VP9 alpha has
no delta problem). Rule of thumb: **webp = `<img>`, webm = `<video>`**; the
white/black flavors are for anything else.

The loop is seamless by construction (tidal lock; frame 60 ≡ frame 0), 3.00s
at 20 fps. Tune via flags: `--size 2048 --frames 120 --apng-size 512`,
`--only a,b,c` for a colorway subset. The colorway set can also be narrowed
by adding `"only": "<name>"` to the recipe.
CRT strengths live in the recipe's `"crt"` block (also studio-tunable);
`"fill": 0.84` is the planet-vs-bake-canvas ratio that keeps the full glow
ramp inside the output (planet display size unchanged); `"flavors"` controls
which backgrounds are encoded.

## Run (interactive studio)

```sh
cd brand/tools/globe-studio
python3 -m http.server 8080
# → http://localhost:8080
```

**Gate (every change, before commit):**

```sh
node --check globe.js && node smoke.mjs
```

`smoke.mjs` executes the module under stub globals and asserts real pixel +
geometry math (plaque centering, ray-cast sampling directions, occlusion
nodes, hull geometry, flame flick ladder, in-place repaint). Syntax green is
not enough — the code must run.

## Logo copies (keep in sync!)

The sixteen `lcg4_*_transparent_*.svg` in this dir are **copies** of the
official transparent plaques in `brand/logo/<palette>/` — `http.server`
cannot serve files above its root, so the studio ships its own. If you
regenerate the lcg4 set, re-sync:

```sh
cd brand/tools/globe-studio
cp ../../logo/*/lcg4_*_transparent_*.svg .
```

## Workflow

1. Pick a **colorway** — 4 palettes × 4 treatments (flat / outline /
   fillstroke / full CRT) — bakes ~2s (fullcrt ~4s: the CRT post runs per frame)
2. Dial the planet (spin, atmosphere, shine, tilt) and the orbit (rx, ry, tilt, ship scale)
3. **Pause → scrub** the loop → frame-step ±0.05s until the frame sings
4. **Export PNG** — transparent background, re-baked at full size (512/1024/2048),
   filename carries the loop time: `globe-radialpop-t2.35s-1024px.png`
5. **Copy settings JSON** — the recipe; any frame is reproducible from (JSON, T)

## Physics notes

- **Tidal lock:** planet spin period = ship orbit period (`spin s/rev`), so the
  loop is seamless by construction
- **The logo is a plaque:** the **transparent lcg4 SVG** for the selected
  palette/variant is rasterized once and drawn onto the sphere's face —
  ground fill (the palette bg) + logo square, with size/lat/lon/wrap tuners.
  It rotates into and out of view like a continent shaped like the mark
- **fullcrt = post-process, not a plaque:** the flat plaque renders clean,
  then `applyCrtPost` (lcg-core) adds chromatic split, phosphor bloom,
  scanlines and vignette over the whole disc and cuts the circle back out
  (hard tube edge — the soft atmo halo is traded for it; the bloom supplies
  the glow). Strengths are the `crt` tuner group / recipe `"crt"` block
- **Ship = verbatim hub player port** (`hub/render.ts drawHull` + `drawEngineFlame`):
  5-point platinumbelt chevron `[[12,0],[-9,-7.5],[-6.75,-3.75],[-6.75,3.75],[-9,7.5]]`
  stroked at width 2; engine plume is a **stroked triangle** out of the
  tail-notch corners, apex `-6.75 - 14·flick`, flick cycling `[0.55, 0.8, 1.0]`
  every 0.08s, width 1.5, orange `0xff8800` @ 0.95, gated `spool > 0.02`,
  drawn under the hull (hub rule: flare color constant, hull takes any color —
  default vector-monitor green `#33ff33`). The `thrust` slider drives the
  hub's `spool`. RCS plumes omitted (maneuver-only; the orbit ship coasts)
- **Occlusion:** the ship hides only when behind the planet *and* inside its
  silhouette — visible past the limb; zoom-independent by geometry
- **Zoom** scales planet + orbit together so the whole ellipse fits the frame
- Planet renders by ray-casting each pixel against the sphere and sampling the
  plaque equirect — true foreshortening, seam-free wrap
- Rebakes repaint the same 32 canvases in place (never destroy in-use textures)

## SPACE_VECTOR contract

`globe.js` is a parameterized module, deliberately scene-agnostic:

| Export | Purpose |
|---|---|
| `LCG.makeColorways()` | palette table (SVG file + atmosphere + ground) — swap/extend for your own |
| `LCG.loadLogo(url)` / `LCG.paintPlaqueEquirect(img, cw, params)` | logo plaque → 2:1 equirect canvas |
| `LCG.paintFrame(cv, eData, ew, eh, spin, cw, opts)` | one rotation frame painted into an existing canvas (ray-cast) |
| `LCG.hullPoints(scale)` / `LCG.shipPose(t, P, orb)` / `LCG.hash(n)` | platinumbelt hull geometry + orbital pose + hub flicker |

The Phaser scene in this file is a thin consumer. To use as the SPACE_VECTOR
loading animation: import the module, pass your own palette/ship code, drive
`t` from your own clock. This repo's copies are the *brand* renders; SV's will
be the live ones.
