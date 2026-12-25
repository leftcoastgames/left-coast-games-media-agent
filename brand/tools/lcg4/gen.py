#!/usr/bin/env python3
"""LCG monogram v4 — absorbed generator for the four canonical variants.
Produces: brand/logo/<palette>/ tiles and brand/logo/sheets/ (+ .png via inkscape).
Consumes: the frozen v3 geometry (cell 36, Baloo 2 stack) — pure stdlib, no font file required.
"""
import os
import subprocess

# ---------------- palettes (carried over from v2/v3, verbatim) ----------------
PALETTES = {
    'radialpop': {'bg':'#0D1930','line':'#2A4066','L':'#2E6BF6','C':'#FF5FA2','G':'#FF9E45','title':'#DCE6FF','dim':'#8FA3C8'},
    'vaporwave': {'bg':'#150D33','line':'#3A2A6B','L':'#4DEEEA','C':'#FF6EC7','G':'#FCEFD8','title':'#EDE6FF','dim':'#9C8FD0'},
    'goldfoil':  {'bg':'#1A1206','line':'#4A3A14','L':'#F2DC8C','C':'#D4AF37','G':'#9A7B1E','title':'#F5EBCE','dim':'#A8935E'},
    'gameboy':   {'bg':'#0F380F','line':'#306230','L':'#9BBC0F','C':'#CADC9F','G':'#8BAC0F','title':'#CADC9F','dim':'#7A9A5A'},
}

# ---------------- frozen geometry (v3 cell 36, Baloo 2 XBold) ----------------
PATHS = {
    'G': 'M280.16129032258067 144.67741935483872V244.35483870967744Q280.16129032258067 259.35483870967744 274.8387096774194 266.61290322580646Q269.51612903225805 273.8709677419355 257.90322580645164 280.6451612903226Q244.35483870967744 288.3870967741936 218.4677419354839 294.1935483870968Q192.58064516129033 300.0 166.93548387096774 300.0Q120.48387096774195 300.0 82.5 284.0322580645161Q44.516129032258064 268.06451612903226 22.258064516129032 233.70967741935485Q0.0 199.35483870967744 0.0 145.16129032258067Q0.0 94.35483870967744 22.5 59.51612903225808Q45.0 24.67741935483872 82.98387096774194 6.774193548387103Q120.96774193548387 -11.129032258064512 167.90322580645162 -11.129032258064512Q198.38709677419357 -11.129032258064512 220.88709677419354 -4.596774193548384Q243.38709677419354 1.9354838709677438 255.48387096774192 13.790322580645181Q267.5806451612903 25.64516129032262 267.5806451612903 41.61290322580646Q267.5806451612903 53.70967741935485 261.2903225806451 63.14516129032259Q255.0 72.58064516129033 246.77419354838707 77.90322580645162Q234.67741935483872 70.64516129032259 216.29032258064518 63.8709677419355Q197.90322580645162 57.09677419354841 174.19354838709677 57.09677419354841Q148.5483870967742 57.09677419354841 128.70967741935485 67.98387096774195Q108.87096774193549 78.87096774193549 97.98387096774194 98.46774193548389Q87.09677419354838 118.06451612903228 87.09677419354838 144.67741935483872Q87.09677419354838 173.70967741935488 97.5 193.30645161290326Q107.90322580645162 212.90322580645164 126.29032258064517 222.58064516129036Q144.67741935483872 232.25806451612905 168.38709677419357 232.25806451612905Q179.03225806451613 232.25806451612905 187.01612903225805 230.08064516129036Q195.0 227.90322580645164 199.35483870967744 225.9677419354839V179.51612903225808H147.58064516129033Q144.67741935483872 174.1935483870968 142.01612903225805 165.48387096774195Q139.3548387096774 156.7741935483871 139.3548387096774 147.0967741935484Q139.3548387096774 129.67741935483872 147.33870967741933 121.93548387096776Q155.32258064516128 114.1935483870968 167.90322580645162 114.1935483870968H249.67741935483872Q264.19354838709677 114.1935483870968 272.1774193548387 122.17741935483873Q280.16129032258067 130.16129032258067 280.16129032258067 144.67741935483872Z',
    'C': 'M244.8387096774194 40.64516129032259Q244.8387096774194 52.741935483870975 238.5483870967742 62.17741935483872Q232.25806451612902 71.61290322580646 224.03225806451613 76.93548387096774Q211.93548387096774 68.70967741935485 197.4193548387097 62.90322580645163Q182.90322580645162 57.09677419354841 164.03225806451613 57.09677419354841Q139.3548387096774 57.09677419354841 122.1774193548387 67.50000000000001Q105.0 77.90322580645162 96.04838709677419 97.50000000000001Q87.09677419354838 117.09677419354841 87.09677419354838 144.67741935483872Q87.09677419354838 187.25806451612905 108.62903225806451 209.5161290322581Q130.16129032258064 231.77419354838713 168.38709677419357 231.77419354838713Q188.2258064516129 231.77419354838713 202.01612903225805 226.45161290322585Q215.80645161290323 221.12903225806454 228.38709677419357 214.35483870967744Q236.61290322580646 220.64516129032262 241.20967741935485 230.32258064516134Q245.80645161290323 240.00000000000003 245.80645161290323 252.58064516129033Q245.80645161290323 263.7096774193549 240.0 272.90322580645164Q234.19354838709677 282.0967741935484 220.16129032258064 288.3870967741936Q211.45161290322582 292.258064516129 195.48387096774195 296.1290322580645Q179.51612903225808 300.0 156.7741935483871 300.0Q113.2258064516129 300.0 77.66129032258064 283.5483870967742Q42.096774193548384 267.0967741935484 21.048387096774192 232.74193548387098Q0.0 198.38709677419357 0.0 144.67741935483872Q0.0 94.35483870967744 20.322580645161292 59.75806451612905Q40.645161290322584 25.16129032258067 75.24193548387098 7.016129032258078Q109.83870967741936 -11.129032258064512 151.45161290322582 -11.129032258064512Q180.96774193548387 -11.129032258064512 201.7741935483871 -4.354838709677409Q222.58064516129033 2.419354838709694 233.70967741935488 14.032258064516157Q244.8387096774194 25.64516129032262 244.8387096774194 40.64516129032259Z',
    'L': 'M0.0 84.67741935483872H84.6774193548387V295.6451612903226L45.0 300.0Q24.193548387096776 300.0 12.096774193548388 287.9032258064516Q0.0 275.80645161290323 0.0 255.0ZM45.0 300.0V231.7741935483871H195.48387096774195Q198.8709677419355 237.0967741935484 201.7741935483871 245.80645161290323Q204.67741935483872 254.51612903225808 204.67741935483872 264.6774193548387Q204.67741935483872 282.58064516129036 196.93548387096774 291.2903225806452Q189.19354838709677 300.0 175.64516129032256 300.0ZM84.6774193548387 196.45161290322582H0.0V4.354838709677438Q5.806451612903224 3.3870967741935374 17.177419354838708 1.6935483870967687Q28.548387096774192 0.0 39.19354838709677 0.0Q63.38709677419355 0.0 74.03225806451613 8.225806451612897Q84.6774193548387 16.451612903225794 84.6774193548387 40.16129032258067Z',
}
GRP = 'translate(83.11,77.74) scale(1.2342)'
ORDER = 'GCL'            # back -> front (L front, C mid, G back)
GRP = 'translate(83.11,77.74) scale(1.2342)'          # design -> tile fit transform (frozen)
SW = 17.0                # keyline stroke width (gap outside each glyph = SW/2)
TILE = 512.0             # tile size
RX = 56                  # tile corner radius

# ---------------- stacking primitives (verbatim from v4) ----------------
def stack(pal):
    """The plain cell-36 stack: bg keyline + colored fill, back to front."""
    out = []
    for ch in ORDER:
        out.append(f'<path d="{PATHS[ch]}" fill="none" stroke="{pal["bg"]}" stroke-width="{SW:.0f}" stroke-linejoin="round"/>')
        out.append(f'<path d="{PATHS[ch]}" fill="{pal[ch]}"/>')
    return out

def ghosts(pal, dx):
    """RGB-split ghost copies drawn behind the stack."""
    out = []
    for ch in ORDER:
        out.append(f'<path d="{PATHS[ch]}" transform="translate({-dx:.0f},0)" fill="{pal["L"]}" opacity="0.5"/>')
    for ch in ORDER:
        out.append(f'<path d="{PATHS[ch]}" transform="translate({dx:.0f},0)" fill="{pal["C"]}" opacity="0.5"/>')
    return out

def glow(pal):
    """Fake phosphor bloom: stacked stroke rings behind each glyph."""
    out = []
    for ch in ORDER:
        for w, a in ((44, 0.09), (32, 0.13), (21, 0.18), (12, 0.24)):
            out.append(f'<path d="{PATHS[ch]}" fill="none" stroke="{pal[ch]}" stroke-width="{w}" opacity="{a}" stroke-linejoin="round"/>')
    return out

def scanline_rects():
    """Raw scanline rects (tile-space) — wrapper chooses clip vs ink-mask."""
    out = []
    y = 0.0
    while y < TILE:
        out.append(f'<rect x="0" y="{y:.1f}" width="{TILE:.0f}" height="1.9" fill="#000000" opacity="0.20"/>')
        y += 4.0
    return out

def scanlines(uid):
    """The CRT scanline group clipped to the tile."""
    out = [f'<g clip-path="url(#{uid}tile)">']
    out += scanline_rects()
    out.append('</g>')
    return out

def vignette_defs(uid):
    """The radial vignette gradient def for the fullcrt treatment."""
    return (f'<radialGradient id="{uid}vg" cx="50%" cy="46%" r="72%">'
            f'<stop offset="55%" stop-color="#000000" stop-opacity="0"/>'
            f'<stop offset="100%" stop-color="#000000" stop-opacity="0.5"/></radialGradient>')

def tile_clip_defs(uid):
    """The squircle clip-path def bounding a tile."""
    return f'<clipPath id="{uid}tile"><rect width="{TILE:.0f}" height="{TILE:.0f}" rx="{RX}"/></clipPath>'

# ---------------- keeper dispatch (01 / 02 / 03 / 13) ----------------

KEEPERS = ['flat', 'outline', 'fillstroke', 'fullcrt']
CELL_NO = {'flat': '01', 'outline': '02', 'fillstroke': '03', 'fullcrt': '13'}

def mark_elements(pal, uid, code):
    """The mark's SVG elements for one treatment — flat, outline, fillstroke, or fullcrt."""
    body = []
    if code == 'flat':
        body = stack(pal)
    elif code == 'outline':
        # two-pass: stroke under, bg fill over — Baloo's L is built from
        # overlapping contours; the final fill hides the junction edges.
        for ch in ORDER:
            body.append(f'<path d="{PATHS[ch]}" fill="none" stroke="{pal[ch]}" stroke-width="11" stroke-linejoin="round"/>')
            body.append(f'<path d="{PATHS[ch]}" fill="{pal["bg"]}"/>')
    elif code == 'fillstroke':
        for ch in ORDER:
            body.append(f'<path d="{PATHS[ch]}" fill="none" stroke="{pal["title"]}" stroke-width="10" stroke-linejoin="round"/>')
            body.append(f'<path d="{PATHS[ch]}" fill="{pal[ch]}"/>')
    elif code == 'fullcrt':
        body = ghosts(pal, 10) + glow(pal) + stack(pal)
    return [], body

def overlay_elements(pal, uid, code):
    """The CRT overlay defs and elements — only the fullcrt treatment has them."""
    defs, body = [], []
    if code == 'fullcrt':
        defs.append(tile_clip_defs(uid))
        defs.append(vignette_defs(uid))
        body += scanlines(uid)
        body.append(f'<rect width="{TILE:.0f}" height="{TILE:.0f}" rx="{RX}" fill="url(#{uid}vg)"/>')
    return defs, body

def tile_svg(pal, uid, code):
    """Assemble one 512×512 tile SVG from the mark and its overlays."""
    mdefs, marks = mark_elements(pal, uid, code)
    odefs, overlays = overlay_elements(pal, uid, code)
    parts = []
    alldefs = ''.join(mdefs + odefs)
    if alldefs:
        parts.append(f'<defs>{alldefs}</defs>')
    parts.append(f'<rect width="{TILE:.0f}" height="{TILE:.0f}" rx="{RX}" fill="{pal["bg"]}"/>')
    parts.append(f'<g transform="{GRP}">' + ''.join(marks) + '</g>')
    parts += overlays
    return ('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" width="512" height="512">\n'
            + '\n'.join(parts) + '\n</svg>\n')

# ---------------- transparent tiles (ink-mask construction) ----------------
# One ink mask built by the same paint order (white fills, black keyline
# strokes) gives: colored fills under mask = true cut gaps (G-hook hole
# preserved); scanlines/vignette clipped to ink only; ghosts+glow masked by
# the inverse so the phosphor bloom feathers into transparency outside the
# ink + keyline moat, matching the button version's intensity natively.

def _ink_mask_defs(uid):
    """The ink mask: white letter fills cut by the next letter's black keyline stroke."""
    # paint order: white fill(letter) → black stroke of the NEXT letter's
    # keyline (that stroke is what cuts the gap into what's behind it)
    m = f'<mask id="{uid}ink" maskUnits="userSpaceOnUse" x="0" y="0" width="512" height="512">'
    m += f'<rect width="{TILE:.0f}" height="{TILE:.0f}" fill="#000000"/>'
    for i, ch in enumerate(ORDER):
        m += f'<path d="{PATHS[ch]}" fill="#ffffff"/>'
        if i < len(ORDER) - 1:
            nxt = ORDER[i + 1]
            m += f'<path d="{PATHS[nxt]}" fill="none" stroke="#000000" stroke-width="{SW:.0f}" stroke-linejoin="round"/>'
    return m + '</mask>'

def _ink_inverse_defs(uid):
    """The inverse ink mask — the phosphor bloom feathers outside the ink + keyline moat."""
    m = f'<mask id="{uid}inv" maskUnits="userSpaceOnUse" x="0" y="0" width="512" height="512">'
    m += f'<rect width="{TILE:.0f}" height="{TILE:.0f}" fill="#ffffff"/>'
    for i, ch in enumerate(ORDER):
        m += f'<path d="{PATHS[ch]}" fill="#000000"/>'
        if i < len(ORDER) - 1:
            nxt = ORDER[i + 1]
            m += f'<path d="{PATHS[nxt]}" fill="none" stroke="#000000" stroke-width="{SW:.0f}" stroke-linejoin="round"/>'
    return m + '</mask>'

def transparent_mark(pal, uid, code):
    """defs + body for the transparent version of a variant."""
    defs, body = [], []
    flat_fills = ''.join(f'<path d="{PATHS[ch]}" fill="{pal[ch]}"/>' for ch in ORDER)
    if code == 'fillstroke':
        # paper strokes self-occlude; interior hook gap transparent by paint order
        for ch in ORDER:
            body.append(f'<path d="{PATHS[ch]}" fill="none" stroke="{pal["title"]}" stroke-width="10" stroke-linejoin="round"/>')
            body.append(f'<path d="{PATHS[ch]}" fill="{pal[ch]}"/>')
        return defs, body
    if code == 'outline':
        # replicate the button's paint order exactly: white stroke(G) → black
        # fill(G) (hides G's stroke inner half) → black stroke(C) (C's opaque
        # stroke covers what's under it) → white stroke(C) → black fill(C) →
        # black stroke(L) → white stroke(L) → black fill(L). Outer stroke
        # halves survive; inner halves and overlaps cut to transparency.
        defs.append(f'<mask id="{uid}oink" maskUnits="userSpaceOnUse" x="0" y="0" width="512" height="512">'
                    + f'<rect width="{TILE:.0f}" height="{TILE:.0f}" fill="#000000"/>')
        for i, ch in enumerate(ORDER):
            if i > 0:
                defs[0] += f'<path d="{PATHS[ch]}" fill="none" stroke="#000000" stroke-width="11" stroke-linejoin="round"/>'
            defs[0] += f'<path d="{PATHS[ch]}" fill="none" stroke="#ffffff" stroke-width="11" stroke-linejoin="round"/>'
            defs[0] += f'<path d="{PATHS[ch]}" fill="#000000"/>'
        defs[0] += '</mask>'
        strokes = ''.join(f'<path d="{PATHS[ch]}" fill="none" stroke="{pal[ch]}" stroke-width="11" stroke-linejoin="round"/>' for ch in ORDER)
        body.append(f'<g mask="url(#{uid}oink)">{strokes}</g>')
        return defs, body
    # flat + fullcrt
    defs.append(_ink_mask_defs(uid))
    defs.append(_ink_inverse_defs(uid))
    if code == 'fullcrt':
        body.append(f'<g mask="url(#{uid}inv)">' + ''.join(ghosts(pal, 10) + glow(pal)) + '</g>')
    body.append(f'<g mask="url(#{uid}ink)">{flat_fills}</g>')
    if code == 'fullcrt':
        body.append(f'<g mask="url(#{uid}ink)">' + ''.join(scanline_rects()) + '</g>')
        defs.append(vignette_defs(uid))
        body.append(f'<g mask="url(#{uid}ink)"><rect width="{TILE:.0f}" height="{TILE:.0f}" rx="{RX}" fill="url(#{uid}vg)"/></g>')
    return defs, body

def tile_svg_transparent(pal, uid, code):
    """Assemble a transparent-background tile SVG via the ink masks."""
    defs, marks = transparent_mark(pal, uid, code)
    parts = []
    if defs:
        parts.append(f'<defs>{"".join(defs)}</defs>')
    parts.append(f'<g transform="{GRP}">' + ''.join(marks) + '</g>')
    return ('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" width="512" height="512">\n'
            + '\n'.join(parts) + '\n</svg>\n')

# ---------------- 2x2 keeper sheet ----------------

CELL_META = [
    ('flat',      '01 FLAT',        'the canonical mark'),
    ('outline',   '02 OUTLINE',     'line-art construction view'),
    ('fillstroke','03 FILL+STROKE', 'paper-tone outline, brand-ready'),
    ('fullcrt',   '13 FULL CRT',    'campaign / social asset'),
]

def sheet_svg(pal, pal_name):
    """Assemble the 2×2 keeper sheet SVG for one palette."""
    W, H = 1160, 660
    o = [f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {W} {H}" width="{W}" height="{H}" font-family="DejaVu Sans Mono, monospace">',
         f'<rect width="{W}" height="{H}" fill="#07070C"/>',
         f'<text x="40" y="48" font-size="26" font-weight="bold" fill="{pal["title"]}">LCG monogram — canonical set — {pal_name}</text>',
         f'<text x="40" y="74" font-size="14" fill="{pal["dim"]}">palette: bg {pal["bg"]} · L {pal["L"]} · C {pal["C"]} · G {pal["G"]} · paper {pal["title"]}</text>']
    for i, (code, name, _d) in enumerate(CELL_META):
        r, c = divmod(i, 2)
        ox, oy = 70 + c * 520, 110 + r * 260
        uid = f'{pal_name[:2]}{i + 1:02d}'
        tile = tile_svg(pal, uid, code)
        o.append(f'<defs><clipPath id="{uid}sc"><rect width="512" height="512" rx="56"/></clipPath></defs>')
        o.append(f'<g transform="translate({ox},{oy}) scale(0.42)"><g clip-path="url(#{uid}sc)">{tile}</g></g>')
        o.append(f'<text x="{ox + 215:.0f}" y="{oy + 232:.0f}" font-size="14" font-weight="bold" fill="{pal["title"]}" text-anchor="middle">{name}</text>')
    o.append('</svg>\n')
    return '\n'.join(o)

# ---------------- main ----------------

def main():
    """Write every palette's tiles and sheets into brand/logo/."""
    here = os.path.dirname(os.path.abspath(__file__))
    root = os.path.abspath(os.path.join(here, '..', '..', 'logo'))
    for pal_name, pal in PALETTES.items():
        os.makedirs(os.path.join(root, pal_name), exist_ok=True)
        print(f'== {pal_name} ==')
        for code in KEEPERS:
            uid = f'{pal_name[:2]}{CELL_NO[code]}'
            svg = tile_svg(pal, uid, code)
            out = os.path.join(root, pal_name, f'lcg4_{CELL_NO[code]}_{code}_{pal_name}.svg')
            with open(out, 'w') as f:
                f.write(svg)
            print('  ' + out)
        sheet = sheet_svg(pal, pal_name)
        sp = os.path.join(root, 'sheets', f'sheet_{pal_name}.svg')
        os.makedirs(os.path.dirname(sp), exist_ok=True)
        with open(sp, 'w') as f:
            f.write(sheet)
        png = sp[:-4] + '.png'
        subprocess.run(['inkscape', sp, '--export-type=png',
                        '--export-width=2320', f'--export-filename={png}'], check=True)
        print('  ' + sp + ' + .png')

if __name__ == '__main__':
    main()
