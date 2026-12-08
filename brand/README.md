# Left Coast Games — brand

The logo system: a cyan planet with the California coastline in green along its
limb, semi-transparent clouds, and the SPACE_VECTOR hub chevron ship in orange
on a tilted orbit that passes behind and in front of the planet.

## Files
| File | What |
|---|---|
| `logo-master.svg` | layered Inkscape master — every variant is a layer state of this file |
| `orbit-animation.svg` | self-contained looping animation (SMIL; works in `<img>` tags) |
| `favicon.svg` | orb + coast only (the 16/32px variant — ship/clouds/orbit dropped per §4) |
| `coast/coast-paths.txt` | the California coastline as SVG paths (Natural Earth 10m, public domain) at three simplification levels |
| `coast/coast-preview.svg` | the three levels overlaid — pick one, then smooth in Inkscape |
| `exports/` | generated PNGs — never hand-edited |
| `tools/export-pngs.sh` | regenerates `exports/` from the masters (Inkscape CLI) |
| `tools/coast-extract.mjs` | coastline extractor (Node, zero deps; data URL inside) |

## Variant hierarchy (§4)
| Variant | Contents | Used for |
|---|---|---|
| Full lockup | orbit + ship + orb + coast + clouds | website headers, thumbnails, banners |
| Medium | orb + coast (+ clouds) | avatars (TikTok 1024, Steam, YouTube) |
| Favicon | orb + coast only | 16/32px — test in a real tab bar |

## Palette (lineage decision pending — pick one line and stay on it)
- **Hub lineage**: cyan `#00ffcc` (SHIP_COLORS[0], the ping rings' color), orange `#ff8800` (the engine flare), deep space `#050a10`
- **Strategy §4 lineage**: cyan `#2DE1FC`, sunset orange `#FF6C11`, deep space `#12071F`/`#0F0E17`, off-white `#F5F3FF`
- Coast green: not in either palette — owner picks (placeholder `#3fbf7f`)

## The ship (from the hub, exact)
`hub/render.ts drawShip()`: chevron polygon `(14,0) (-11,-8) (-7,0) (-11,8)`,
**stroked outline** (2px, not filled), closed. Engine flare color `#ff8800`.
The logo scales this ×6 (stroke ≈ 7px at master scale).

## Animation tuning knobs (`orbit-animation.svg`)
- Orbit: ellipse rx 210 / ry 90, rotated −18°, center = planet center
- Loop: `dur="3.6s"` — shorter = more urgent, longer = calmer
- The behind/front swap: two ship groups on the same motion path, opacity
  flips discretely at `keyTimes 0.5` (the ellipse's left/right nodes)
- The front arc renders brighter than the back arc — depth cue, keep it

## Exports
```sh
./brand/tools/export-pngs.sh
```
