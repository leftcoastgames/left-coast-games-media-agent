# LCG brand assets

## Canonical logo — lcg4 set (`logo/`)

The official mark is **v4 cell 36**: Baloo 2 ExtraBold letterforms in the
Z-LCG stack (L front · C mid · G back, shared left + bottom ink edges,
background-colored keyline gaps). Four rendering variants × four palettes:

| Variant | Role |
|---|---|
| `lcg4_01_flat` | **primary** — the mark, untouched |
| `lcg4_02_outline` | line-art / construction view |
| `lcg4_03_fillstroke` | paper-tone outline — brand-ready |
| `lcg4_13_fullcrt` | scanlines + glow + split + vignette — campaign/social |

Palettes: `radialpop` (default) · `vaporwave` (campaigns) · `goldfoil`
(premium) · `gameboy` (merch). Palette hexes live in `tools/lcg4/gen.py`.

**Regenerate:** `cd brand/tools/lcg4 && python3 gen.py` — pure stdlib; the
glyph geometry is frozen (extracted from the v4 outputs, so the Baloo 2 font
file is not required). Outputs land in `logo/` + `logo/sheets/` (2×2
comparison sheets, PNG via inkscape).

Provenance: `~/Downloads/lcg-effects-v4` (owner's exploration, round 4).
All 24 tiles in `logo/` were pixel-diff-verified (AE = 0) against that set.

## Superseded — still in use by the globe pipeline

`logo-master.svg`, `logo-vaporwave.svg`, `logo-goldfoil.svg`,
`logo-gameboy.svg`, `variants/`, and `tools/variant-gen.mjs` are the **old
hand-drawn monogram** (superseded by lcg4). They remain because
`tools/globe-studio/` + `globe-recipe.json` + `animations/` consume them.
**Follow-up:** re-render the globe loops with the lcg4 flats (requires a
recipe re-tune — lcg4 palettes have their own bg grounds).

## Globe animation

See `tools/globe-studio/README.md` — recipe in `globe-recipe.json`, hero
stills in `exports/globe/`, loops in `animations/` (4 × WebM-alpha @1024 +
animated WebP @512), headless renderer `render-loop.mjs`.
