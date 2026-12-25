#!/usr/bin/env python3
"""gen-exports.py — the lcg4 PNG exports: buttons and transparents.
Produces: brand/exports/<palette>/ buttons, transparents, and transparent SVGs in brand/logo/.
Consumes: the PALETTES/KEEPERS tables from gen.py and inkscape for the rasterization.
"""
import os
import subprocess

from gen import PALETTES, KEEPERS, CELL_NO, tile_svg, tile_svg_transparent

BUTTON_SIZES = [1024, 512, 256, 128]
TRANSPARENT_SIZES = [1024, 512, 256, 128, 64, 32]

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.abspath(os.path.join(HERE, '..', '..', 'logo'))
EXPORTS = os.path.abspath(os.path.join(HERE, '..', '..', 'exports'))


def rasterize(svg_path, size, out):
    """Inkscape-rasterize an SVG to a square PNG at the given size."""
    subprocess.run(['inkscape', svg_path, '--export-type=png',
                    f'--export-width={size}', f'--export-height={size}',
                    f'--export-filename={out}'], check=True)


def main():
    """Render every palette × keeper × size into brand/exports/."""
    for pal_name, pal in PALETTES.items():
        outdir = os.path.join(EXPORTS, pal_name)
        os.makedirs(outdir, exist_ok=True)
        print(f'== {pal_name} ==')
        for code in KEEPERS:
            no = CELL_NO[code]
            uid = f'{pal_name[:2]}{no}'
            btn_svg = tile_svg(pal, uid, code)
            tr_svg = tile_svg_transparent(pal, uid, code)
            btn_path = os.path.join(ROOT, pal_name, f'lcg4_{no}_{code}_{pal_name}.svg')
            tr_path = os.path.join(ROOT, pal_name, f'lcg4_{no}_{code}_transparent_{pal_name}.svg')
            with open(btn_path, 'w') as f:
                f.write(btn_svg)
            with open(tr_path, 'w') as f:
                f.write(tr_svg)
            for s in BUTTON_SIZES:
                rasterize(btn_path, s, os.path.join(outdir, f'{code}-button-{s}.png'))
            for s in TRANSPARENT_SIZES:
                rasterize(tr_path, s, os.path.join(outdir, f'{code}-transparent-{s}.png'))
            print(f'  {code}: {len(BUTTON_SIZES)} button + {len(TRANSPARENT_SIZES)} transparent PNGs')

if __name__ == '__main__':
    main()
