#!/usr/bin/env node
// planet-gen.mjs — stylized coast variants for the LCG planet logo.
// The coast is INVENTED: a handful of anchors, Catmull-Rom smoothed into fat
// curves, filled orange, clipped to the cyan disc. Two colors, nothing else.
// Zero dependencies.
//
// Usage:  node brand/tools/planet-gen.mjs
// Output: brand/coast/planet-variants.svg      (labelled sheet — pick one)
//         brand/coast/variants/vN-name.svg     (clean standalone files)

import { writeFileSync, mkdirSync } from 'node:fs';

const CX = 256, CY = 256, R = 210;          // planet
const CYAN = '#00ffcc', ORANGE = '#ff8800', BG = '#0f0e17';

// anchor space: x 0..100 (0=west/ocean edge, 100=east/inland), y 0..100 (top→bottom)
// mapped into: x 90..300, y 40..470 — the coast corridor west of disc center
const mapPt = ([ax, ay]) => [90 + ax * 2.1, 40 + ay * 4.3];

const VARIANTS = [
  { n: 1,  name: 'sweep',      rot: -8,  pts: [[55,0],[30,25],[45,50],[28,75],[50,100]] },
  { n: 2,  name: 'big-bay',    rot: 6,   pts: [[45,0],[60,20],[85,35],[60,50],[35,60],[55,80],[45,100]] },
  { n: 3,  name: 'peninsula',  rot: -12, pts: [[60,0],[30,18],[20,30],[55,42],[70,50],[40,65],[25,75],[60,100]] },
  { n: 4,  name: 'chunky',     rot: 0,   pts: [[50,0],[65,15],[45,30],[62,45],[40,60],[58,75],[42,100]] },
  { n: 5,  name: 'isthmus',    rot: 10,  pts: [[30,0],[55,20],[70,35],[45,50],[42,58],[70,70],[55,100]] },
  { n: 6,  name: 'arc',        rot: -20, pts: [[40,0],[25,30],[22,50],[38,72],[60,100]] },
  { n: 7,  name: 'two-lobes',  rot: 4,   pts: [[65,0],[40,15],[75,35],[85,45],[45,60],[30,72],[70,100]] },
  { n: 8,  name: 'horn',       rot: -15, pts: [[50,0],[35,20],[25,35],[60,48],[85,55],[70,70],[35,85],[55,100]] },
  { n: 9,  name: 'bay-trio',   rot: 8,   pts: [[55,0],[70,15],[45,28],[75,42],[50,55],[72,68],[48,82],[60,100]] },
  { n: 10, name: 'cape',       rot: -5,  pts: [[70,0],[30,20],[28,32],[55,44],[80,50],[85,58],[50,70],[30,82],[65,100]] },
  { n: 11, name: 'diagonal',   rot: -25, pts: [[75,0],[50,25],[65,45],[40,65],[55,100]] },
  { n: 12, name: 'hook',       rot: 12,  pts: [[40,0],[65,18],[80,30],[45,45],[25,55],[50,72],[80,85],[55,100]] },
];

// Catmull-Rom (open) → cubic bezier path, then closed east of the disc
function coastPath(anchors) {
  const pts = anchors.map(mapPt);
  let d = `M ${pts[0][0].toFixed(1)} ${pts[0][1].toFixed(1)} `;
  for (let i = 0; i + 1 < pts.length; i++) {
    const p0 = pts[Math.max(i - 1, 0)], p1 = pts[i], p2 = pts[i + 1], p3 = pts[Math.min(i + 2, pts.length - 1)];
    const c1x = p1[0] + (p2[0] - p0[0]) / 6, c1y = p1[1] + (p2[1] - p0[1]) / 6;
    const c2x = p2[0] - (p3[0] - p1[0]) / 6, c2y = p2[1] - (p3[1] - p1[1]) / 6;
    d += `C ${c1x.toFixed(1)} ${c1y.toFixed(1)} ${c2x.toFixed(1)} ${c2y.toFixed(1)} ${p2[0].toFixed(1)} ${p2[1].toFixed(1)} `;
  }
  const last = pts[pts.length - 1], first = pts[0];
  d += `L 700 ${last[1].toFixed(1)} L 700 ${first[1].toFixed(1)} Z`;
  return d;
}

const cell = (v) => `
  <g transform="translate(${(Math.ceil(v.n / 3) - 1) * 320 + 4} ${((v.n - 1) % 3) * 336 + 4})">
    <rect width="312" height="312" fill="${BG}"/>
    <g clip-path="url(#clip${v.n})">
      <circle cx="${CX}" cy="${CY}" r="${R}" fill="${CYAN}"/>
      <path d="${coastPath(v.pts)}" fill="${ORANGE}" transform="rotate(${v.rot} ${CX} ${CY})"/>
    </g>
    <text x="156" y="300" text-anchor="middle" fill="#8b949e" font-family="monospace" font-size="17">v${v.n} ${v.name}</text>
  </g>`;

const standalone = (v) => `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512" viewBox="0 0 512 512">
  <title>v${v.n} ${v.name}</title>
  <g clip-path="url(#clip)">
    <circle cx="${CX}" cy="${CY}" r="${R}" fill="${CYAN}"/>
    <path d="${coastPath(v.pts)}" fill="${ORANGE}" transform="rotate(${v.rot} ${CX} ${CY})"/>
  </g>
  <defs><clipPath id="clip"><circle cx="${CX}" cy="${CY}" r="${R}"/></clipPath></defs>
</svg>\n`;

const defs = VARIANTS.map((v) => `<clipPath id="clip${v.n}"><circle cx="256" cy="256" r="${R}"/></clipPath>`).join('');

mkdirSync(new URL('../coast/variants/', import.meta.url).pathname, { recursive: true });
let sheet = `<svg xmlns="http://www.w3.org/2000/svg" width="1288" height="1012" viewBox="0 0 1288 1012">
<defs>${defs}</defs>
<rect width="1288" height="1012" fill="#1c2430"/>
<text x="16" y="30" fill="#8b949e" font-family="monospace" font-size="18">pick a number — refine its params in planet-gen.mjs</text>
${VARIANTS.map(cell).join('\n')}
</svg>\n`;
writeFileSync(new URL('../coast/planet-variants.svg', import.meta.url).pathname, sheet);

const vdir = new URL('../coast/variants/', import.meta.url).pathname;
for (const v of VARIANTS) {
  writeFileSync(`${vdir}v${v.n}-${v.name}.svg`, standalone(v).replace(`url(#clip)`, `url(#clip)`));
}
console.log(`wrote planet-variants.svg + ${VARIANTS.length} standalone variants → brand/coast/`);
