#!/usr/bin/env node
// monogram-gen.mjs — L/C/G square monogram variants (synthwave palette).
// The three letters share the square skeleton: G in back (crossbar + stub
// peek at the middle-right), C in the middle (owns the top), L in front
// (left column + bottom). Opaque strokes: front letters overwrite the back.
//
// Usage:  node brand/tools/monogram-gen.mjs
// Output: brand/monogram/variants.svg        (labelled sheet — pick one)
//         brand/monogram/vN-name.svg         (clean standalone files)

import { writeFileSync, mkdirSync } from 'node:fs';

const OUT = new URL('../monogram/', import.meta.url).pathname;
const M = 40, CELL = 108;
const gx = (i) => M + i * CELL;
const gy = (i) => M + i * CELL;

const PAL = {
  magenta: '#F72585', cyan: '#2DE1FC', orange: '#FF6C11',
  white: '#F5F3FF', space: '#0F0E17',
};

function letterPath(letter, barLen = 2.4, stub = true, inset = 0) {
  const a = inset, b = 4 - inset;
  if (letter === 'L')
    return `M ${gx(a)} ${gy(a)} L ${gx(a)} ${gy(b)} L ${gx(b)} ${gy(b)}`;
  if (letter === 'C')
    return `M ${gx(b)} ${gy(a)} L ${gx(a)} ${gy(a)} L ${gx(a)} ${gy(b)} L ${gx(b)} ${gy(b)}`;
  const barEnd = gx(Math.max(barLen + inset, a + 0.3));
  const stubX = gx(b);
  let d = `M ${gx(b)} ${gy(a)} L ${gx(a)} ${gy(a)} L ${gx(a)} ${gy(b)} L ${gx(b)} ${gy(b)}`;
  if (stub) d += ` M ${stubX} ${gy(2.5)} L ${stubX} ${gy(b)}`;
  d += ` M ${stubX} ${gy(2.5)} L ${barEnd} ${gy(2.5)}`;
  return d;
}

const stroke = (d, color, width, caps, extra = '') =>
  `<path d="${d}" fill="none" stroke="${color}" stroke-width="${width}"
     stroke-linecap="${caps}" stroke-linejoin="${caps === 'round' ? 'round' : 'miter'}" ${extra}/>`;

function seededStars() {
  let a = 9;
  const rnd = () => { a |= 0; a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  let s = '';
  for (let i = 0; i < 46; i++)
    s += `<circle cx="${(rnd() * 512).toFixed(0)}" cy="${(rnd() * 512).toFixed(0)}" r="${(0.6 + rnd() * 1.4).toFixed(1)}" fill="#f5f3ff" opacity="${(0.35 + rnd() * 0.5).toFixed(2)}"/>`;
  return s;
}

const VARIANTS = [
  { n:1,  name:'default',        colors:{L:PAL.magenta, C:PAL.cyan, G:PAL.orange} },
  { n:2,  name:'perm-cyan-L',    colors:{L:PAL.cyan, C:PAL.orange, G:PAL.magenta} },
  { n:3,  name:'perm-orange-L',  colors:{L:PAL.orange, C:PAL.magenta, G:PAL.cyan} },
  { n:4,  name:'rounded',        colors:{L:PAL.magenta, C:PAL.cyan, G:PAL.orange}, caps:'round' },
  { n:5,  name:'neon',           colors:{L:PAL.magenta, C:PAL.cyan, G:PAL.orange}, glow:true, bg:'space' },
  { n:6,  name:'weights',        colors:{L:PAL.magenta, C:PAL.cyan, G:PAL.orange}, widths:{G:52, C:34, L:46} },
  { n:7,  name:'concentric',     colors:{L:PAL.magenta, C:PAL.cyan, G:PAL.orange}, concentric:true },
  { n:8,  name:'long-bar',       colors:{L:PAL.magenta, C:PAL.cyan, G:PAL.orange}, barLen:1.6 },
  { n:9,  name:'tube',           colors:{L:PAL.magenta, C:PAL.cyan, G:PAL.orange}, tube:true, bg:'space' },
  { n:10, name:'chrome',         colors:{L:PAL.magenta, C:PAL.cyan, G:PAL.orange}, chrome:true },
  { n:11, name:'neon-stars',     colors:{L:PAL.magenta, C:PAL.cyan, G:PAL.orange}, glow:true, bg:'stars' },
  { n:12, name:'two-color',      colors:{L:PAL.magenta, C:PAL.magenta, G:PAL.cyan} },
];

const mix = (a, b, t) => {
  const pa = parseInt(a.slice(1), 16), pb = parseInt(b.slice(1), 16);
  const c = [16, 8, 0].map((sh) => Math.round(((pa >> sh) & 255) + (((pb >> sh) & 255) - ((pa >> sh) & 255)) * t));
  return '#' + c.map((x) => x.toString(16).padStart(2, '0')).join('');
};

function chromeDefs(v) {
  const g = (letter, color) => `<linearGradient id="chrome${letter}" x1="0" y1="0" x2="0" y2="1">
    <stop offset="0%" stop-color="${color}"/>
    <stop offset="55%" stop-color="${mix(color, PAL.space, 0.45)}"/>
    <stop offset="100%" stop-color="${mix(color, PAL.white, 0.55)}"/>
  </linearGradient>`;
  return `<defs>${g('L', v.colors.L)}${g('C', v.colors.C)}${g('G', v.colors.G)}</defs>`;
}

function variantInner(v) {
  const colors = v.colors;
  const widths = { L: 44, C: 44, G: 44, ...(v.widths || {}) };
  const caps = v.caps || 'butt';
  const letters = v.concentric
    ? [['G', letterPath('G', 2.4, true, 1.0), colors.G, widths.G],
       ['C', letterPath('C', 2.4, true, 0.5), colors.C, widths.C],
       ['L', letterPath('L', 2.4, true, 0),   colors.L, widths.L]]
    : [['G', letterPath('G', 2.4, true, 0),   colors.G, widths.G],
       ['C', letterPath('C', 2.4, true, 0),   colors.C, widths.C],
       ['L', letterPath('L', 2.4, true, 0),   colors.L, widths.L]];

  const strokes = letters.map(([l, d, color, w]) => {
    if (v.tube) {
      return stroke(d, PAL.space, w + 16, caps)
           + stroke(d, color, w, caps)
           + stroke(d, PAL.white, Math.max(6, w * 0.28), caps);
    }
    const paint = v.chrome ? `url(#chrome${l})` : color;
    return stroke(d, paint, w, caps);
  }).join('\n  ');

  const glowLayer = v.glow
    ? `<g opacity="0.65" filter="url(#glowF${v.n})">${letters.map(([l, d, color, w]) => stroke(d, color, w, caps)).join('\n  ')}</g>`
    : '';
  const glowDef = v.glow ? `<filter id="glowF${v.n}" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="14"/></filter>` : '';

  const bg = v.bg === 'space' ? `<rect width="512" height="512" fill="${PAL.space}"/>`
    : v.bg === 'stars' ? `<rect width="512" height="512" fill="${PAL.space}"/>${seededStars()}`
    : '';

  return `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512" viewBox="0 0 512 512">
  <title>v${v.n} ${v.name} — LCG monogram</title>
  ${glowDef}
  ${bg}
  ${glowLayer}
  ${strokes}
</svg>\n`;
}

mkdirSync(OUT, { recursive: true });
for (const v of VARIANTS) writeFileSync(`${OUT}v${v.n}-${v.name}.svg`, variantInner(v));

const cells = VARIANTS.map((v) => `
  <svg x="${((v.n - 1) % 4) * 320 + 4}" y="${Math.floor((v.n - 1) / 4) * 336 + 34}"
       width="300" height="300" viewBox="0 0 512 512">${variantInner(v)}</svg>
  <text x="${((v.n - 1) % 4) * 320 + 154}" y="${Math.floor((v.n - 1) / 4) * 336 + 322}"
        text-anchor="middle" fill="#8b949e" font-family="monospace" font-size="17">v${v.n} ${v.name}</text>`).join('\n');

writeFileSync(`${OUT}variants.svg`, `<svg xmlns="http://www.w3.org/2000/svg" width="1288" height="1012" viewBox="0 0 1288 1012">
<rect width="1288" height="1012" fill="#1c2430"/>
<text x="16" y="26" fill="#8b949e" font-family="monospace" font-size="16">L/C/G square monogram — pick a number, tune its line in monogram-gen.mjs</text>
${cells}
</svg>\n`);

console.log(`wrote ${OUT}variants.svg + ${VARIANTS.length} monogram variants → brand/monogram/`);