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
- **Occlusion:** the ship hides only when behind the planet *and* inside its
  silhouette — it stays visible past the limb
- Ship geometry is the exact hub chevron (`hub/render.ts drawShip`):
  `[[14,0],[-11,-8],[-7,0],[-11,8]]`, stroked, `#ff8800`, flickering engine flare
- Planet renders by ray-casting each pixel against the sphere and sampling a
  logo-banded equirectangular texture (back shape = ground wrap, C = north band,
  L = west meridian + south band) — true foreshortening, seam-free wrap

## SPACE_VECTOR contract

`globe.js` is a parameterized module, deliberately scene-agnostic:

| Export | Purpose |
|---|---|
| `LCG.makeColorways()` | palette table — swap/extend for your own |
| `LCG.paintEquirect(w, h, spec)` | spec → 2:1 canvas texture |
| `LCG.bakeSphere(size, equirect, cw, opts)` | rotation frames (orthographic ray-cast) |
| `LCG.shipPoints(scale)` / `LCG.shipPose(t, P, orb)` | chevron geometry + orbital pose |

The Phaser scene in this file is a thin consumer. To use as the SPACE_VECTOR
loading animation: import the module, pass your own palette/ship code, drive
`t` from your own clock. This repo's copies are the *brand* renders; SV's will
be the live ones.
