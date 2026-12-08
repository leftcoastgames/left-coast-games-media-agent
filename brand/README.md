# Left Coast Games — brand

The logo system: a cyan planet with an invented California-flavored landmass in
orange (land ≈ ⅓, ocean ≈ ⅔), wispy procedural clouds, planetshine, and a
deep-blue atmosphere with a glow ring — the whole thing softened so it reads
as a blue marble from a distance. The ship (hub chevron, orange) appears in
the orbit animation deliverable, not the static planet.

## Files
| File | What |
|---|---|
| `tools/planet-shape.mjs` | the ONE geometry source — v8 'horn' base, coast corridor, smoothing |
| `tools/planet-gen.mjs` | the 12-variant comparison sheet (flat two-color, pick-a-shape tool) |
| `tools/atmosphere-gen.mjs` | the blue-marble atmosphere layer (8 parameter variants) |
| `coast/planet-variants.svg/.png` | flat comparison sheet |
| `coast/variants/vN-*.svg` | clean standalone flat variants |
| `atmosphere/variants.svg/.png` | atmosphere comparison sheet |
| `atmosphere/atmo-vN.svg` | clean standalone atmosphere renders |
| `exports/` | generated PNGs — never hand-edited |
| `tools/export-pngs.sh` | regenerates `exports/` from the chosen master (Inkscape CLI) |
| `logo-master.svg`, `orbit-animation.svg`, `favicon.svg`, `coast/coast-*.svg/.txt` | legacy real-coastline experiment — superseded by the invented-coast spec, kept for history |

## Usage policy (owner decision, 2026-12-08)
The **full-effect atmospheric render is THE logo for every use** — favicon
included. A simplified flat variant gets made only if a specific size proves
it absolutely necessary (none so far). `favicon.svg` is a placeholder until
the hero is locked, at which point all exports regenerate from it.

## Palette — resolved to the hub lineage
- **Cyan `#00ffcc`** — the planet/ocean (39+15 uses across SPACE_VECTOR; the ping-ring color)
- **Orange `#ff8800`** — the landmass + ship (46 uses; the engine flare; THE space vector orange)
- **Gold `#ffd76e`** — optional highlight/sun (the hub's sun color)
- **Deep space `#050a10`** — hub backdrop (logo placeholder currently `#0f0e17`; swap during craft if wanted)
- **Atmosphere blue** — per-variant, pick from the sheet (deep blues `#0a3d91`…`#1b4fa0`)

## The landmass (invented, not geographic)
8-anchor 'horn' composition: a peninsula horn jutting at mid-height, a notch
behind it, diagonal sweep. Anchors live in `planet-shape.mjs` — tune fatness,
features, and position there; every render regenerates from it.

## The ship (from the hub, exact)
`hub/render.ts drawShip()`: chevron polygon `(14,0) (-11,-8) (-7,0) (-11,8)`,
**stroked outline** (2px, not filled), closed. Engine flare color `#ff8800`.

## Animation tuning knobs (`orbit-animation.svg`)
- Orbit: ellipse rx 210 / ry 90, rotated −18°, center = planet center
- Loop: `dur="3.6s"` — shorter = more urgent, longer = calmer
- Behind/front swap: two ship groups on one motion path, opacity flips
  discretely at `keyTimes 0.5` (the ellipse's left/right nodes)

## Exports
```sh
./brand/tools/export-pngs.sh
```
