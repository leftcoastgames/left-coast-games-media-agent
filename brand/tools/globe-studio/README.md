# Globe Studio

The LCG monogram as a rotating planet, with the SPACE_VECTOR chevron in a
tidally-locked orbit — passes in front, disappears behind, reappears.
One rotation = one orbit = one perfect loop.

## Run

```sh
cd brand/tools/globe-studio
python3 -m http.server 8080
# → http://localhost:8080
```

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
- **Ship = verbatim hub port** (`hub/render.ts drawShip`): stroked chevron,
  engine flare is a single line from the rear point along −heading,
  `len = 10 + spool·16·flick`, flicker **steps at 30Hz** via the hub's
  sin-hash, flare is always orange `0xff8800` (hub rule) while the chevron
  takes any color (default: vector-monitor green `#33ff33`). The `thrust`
  slider drives the hub's `spool` parameter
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
| `LCG.shipPoints(scale)` / `LCG.shipPose(t, P, orb)` / `LCG.hash(n)` | chevron geometry + orbital pose + hub flicker hash |

The Phaser scene in this file is a thin consumer. To use as the SPACE_VECTOR
loading animation: import the module, pass your own palette/ship code, drive
`t` from your own clock. This repo's copies are the *brand* renders; SV's will
be the live ones.
