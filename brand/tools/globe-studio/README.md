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

- `brand/animations/globe-<colorway>.webm` — 1024², VP9 **with alpha**, ~0.6 MB
- `brand/animations/globe-<colorway>-512.webp` — 512² animated WebP with alpha
  (README/site embeds), ~0.6 MB

The loop is seamless by construction (tidal lock; frame 60 ≡ frame 0), 3.00s
at 20 fps. Tune via flags: `--size 2048 --frames 120 --apng-size 512`.
The colorway set can be narrowed by adding `"only": "<name>"` to the recipe.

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

The four `logo-*.svg` in this dir are **copies** of the official masters in
`brand/` — `http.server` cannot serve files above its root, so the studio
ships its own. If you edit the masters, re-sync:

```sh
cd brand/tools/globe-studio
cp ../../logo-master.svg ../../logo-vaporwave.svg ../../logo-goldfoil.svg ../../logo-gameboy.svg .
```

## Workflow

1. Pick a **colorway** (Radial Pop / Vaporwave / Gold Foil / Gameboy) — bakes ~2s
2. Dial the planet (spin, atmosphere, shine, tilt) and the orbit (rx, ry, tilt, ship scale)
3. **Pause → scrub** the loop → frame-step ±0.05s until the frame sings
4. **Export PNG** — transparent background, re-baked at full size (512/1024/2048),
   filename carries the loop time: `globe-radialpop-t2.35s-1024px.png`
5. **Copy settings JSON** — the recipe; any frame is reproducible from (JSON, T)

## Physics notes

- **Tidal lock:** planet spin period = ship orbit period (`spin s/rev`), so the
  loop is seamless by construction
- **The logo is a plaque:** the actual master SVG (`logo-master.svg` for Radial
  Pop, etc.) is rasterized once and drawn onto the sphere's face — ground fill
  + logo square, with size/lat/lon/wrap tuners. It rotates into and out of
  view like a continent shaped like the mark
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
