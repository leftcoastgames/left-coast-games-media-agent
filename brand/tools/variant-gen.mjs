#!/usr/bin/env node
// variant-gen.mjs — 36 color/effect variants of the owner's logo master.
// Reads logo-master.svg at runtime and extracts the three shapes by id —
// the geometry is NEVER duplicated. Variants are fill/stroke/filter surgery.
//
// Usage:  node brand/tools/variant-gen.mjs
// Output: brand/variants/sheet.svg + .png     (6×6 labelled sheet — pick one)
//         brand/variants/vNN-name.svg/.png    (clean standalone files)

import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';

const OUT = new URL('../variants/', import.meta.url).pathname;
const master = readFileSync(new URL('../logo-master.svg', import.meta.url), 'utf8');

// extract the three shapes by id — geometry comes from the master, always
const grab = (id) => {
  const re = new RegExp(`<((?:rect|path)[^>]*id="${id}"[^>]*?)/>`, 's');
  const m = master.match(re);
  if (!m) throw new Error(`shape ${id} not found in logo-master.svg`);
  return m[1];
};
const RAW = { back: grab('rect23'), mid: grab('rect24'), front: grab('rect25') };
const SLOTS = ['back', 'mid', 'front'];

function shapeEl(slot, fill, stroke) {
  let el = RAW[slot].replace('fill:#ff8800', `fill:${fill}`);
  if (stroke) el = el.replace('stroke-width:0.816497', `stroke-width:${stroke.w};stroke:${stroke.c}`);
  return `<${el}/>`;
}
const shapesIn = (color) => SLOTS.map((s) => shapeEl(s, color, null)).join('\n  ');
const seededStars = () => {
  let a = 9;
  const rnd = () => { a |= 0; a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  let s = '';
  for (let i = 0; i < 46; i++)
    s += `<circle cx="${(rnd() * 600).toFixed(0)}" cy="${(rnd() * 600).toFixed(0)}" r="${(0.6 + rnd() * 1.5).toFixed(1)}" fill="#f5f3ff" opacity="${(0.35 + rnd() * 0.5).toFixed(2)}"/>`;
  return s;
};

// ---------------- palette ----------------
const C = {
  m: '#F72585', c: '#2DE1FC', o: '#FF6C11', gold: '#FFD76E', white: '#F5F3FF',
  navy: '#1B4FA0', navyLt: '#2E6FE0', space: '#0F0E17', hubO: '#FF8800', hubC: '#00FFCC',
  navyDark: '#0F2E5E', cyanDark: '#0B7D72', cyanDk2: '#063A38',
  magDk: '#4A0E2E', magMid: '#8F1550', orDk: '#4A1E06', orMid: '#8F3B0C',
  lime: '#C6FF00', pink: '#FF00CC', red: '#E02020', blue: '#2040E0', green: '#20C040',
  g1: '#0F380F', g2: '#306230', g3: '#8BAC0F', g4: '#9BBC0F',
  iceLt: '#A9D8FF', iceMd: '#DCEBFF', iceDk: '#7FB4E8', navyIce: '#0A1A3A',
  maroon: '#2A0A10', goldDk: '#8A5A10',
};

// ---------------- the 36 ----------------
const VARIANTS = [
  { n:1,  name:'synth-classic',  fills:{ back:C.m, mid:C.c, front:C.o } },
  { n:2,  name:'synth-rotate',   fills:{ back:C.o, mid:C.m, front:C.c } },
  { n:3,  name:'synth-cyanback', fills:{ back:C.c, mid:C.o, front:C.m } },
  { n:4,  name:'hub-lineage',    fills:{ back:C.hubO, mid:C.hubC, front:C.gold } },
  { n:5,  name:'navy-gold',      fills:{ back:C.navy, mid:C.navyLt, front:C.gold } },
  { n:6,  name:'duotone-pop',    fills:{ back:C.navyDark, mid:C.navy, front:C.hubO } },
  { n:7,  name:'mono-cyan',      fills:{ back:C.cyanDk2, mid:C.cyanDark, front:C.hubC } },
  { n:8,  name:'mono-magenta',   fills:{ back:C.magDk, mid:C.magMid, front:C.m } },
  { n:9,  name:'mono-orange',    fills:{ back:C.orDk, mid:C.orMid, front:C.hubO } },
  { n:10, name:'earth-tone',     fills:{ back:C.navy, mid:C.hubC, front:C.hubO } },
  { n:11, name:'acid',           fills:{ back:C.lime, mid:C.c, front:C.pink }, bg:'space' },
  { n:12, name:'pastel',         fills:{ back:'#FFD1E8', mid:'#A9D8FF', front:'#FFF3B0' }, bg:'space' },
  { n:13, name:'chrome-v',       fills:{ back:{lin:[C.m, C.space, 'v']}, mid:{lin:[C.c, C.space, 'v']}, front:{lin:[C.o, C.space, 'v']} } },
  { n:14, name:'sunset-ramp',    fills:{ back:{lin:[C.o, C.m, 'v']}, mid:{lin:[C.m, C.navy, 'v']}, front:{lin:[C.gold, C.o, 'v']} } },
  { n:15, name:'horizon-h',      fills:{ back:{lin:[C.m, C.c, 'h']}, mid:{lin:[C.c, C.o, 'h']}, front:{lin:[C.o, C.m, 'h']} } },
  { n:16, name:'diagonal',       fills:{ back:{lin:[C.m, C.navy, 'd']}, mid:{lin:[C.c, C.space, 'd']}, front:{lin:[C.o, C.gold, 'd']} } },
  { n:17, name:'radial-pop',     fills:{ back:{rad:[C.o, C.m]}, mid:{rad:[C.c, C.navy]}, front:{rad:[C.gold, C.o]} } },
  { n:18, name:'neon-fade',      fills:{ back:{lin:[C.m, C.space, 'v']}, mid:{lin:[C.c, C.space, 'v']}, front:{lin:[C.gold, C.space, 'v']} }, bg:'space' },
  { n:19, name:'stripes-diag',   fills:{ back:{pat:['diag', C.space, C.m, 48]}, mid:{pat:['diag', C.space, C.c, 48]}, front:{pat:['diag', C.space, C.o, 48]} }, bg:'space' },
  { n:20, name:'dots',           fills:{ back:{pat:['dots', C.m, C.space, 36]}, mid:{pat:['dots', C.c, C.space, 36]}, front:{pat:['dots', C.o, C.space, 36]} }, bg:'space' },
  { n:21, name:'checker',        fills:{ back:{pat:['checker', C.m, C.space, 30]}, mid:{pat:['checker', C.c, C.space, 30]}, front:{pat:['checker', C.o, C.space, 30]} }, bg:'space' },
  { n:22, name:'scanline-fill',  fills:{ back:{pat:['hlines', C.m, C.space, 12]}, mid:{pat:['hlines', C.c, C.space, 12]}, front:{pat:['hlines', C.o, C.space, 12]} }, bg:'space' },
  { n:23, name:'crosshatch',     fills:{ back:{pat:['cross', C.m, C.space, 18]}, mid:{pat:['cross', C.c, C.space, 18]}, front:{pat:['cross', C.o, C.space, 18]} }, bg:'space' },
  { n:24, name:'carbon',         fills:{ back:{pat:['checker', '#0a0a0a', '#151515', 16]}, mid:{pat:['checker', '#0a0a0a', '#151515', 16]}, front:{pat:['checker', '#101010', '#181818', 16]} },
         stroke:{ back:C.m, mid:C.c, front:C.o }, strokeW:6, bg:'space' },
  { n:25, name:'neon',           fills:{ back:C.m, mid:C.c, front:C.o }, glow:true, bg:'space' },
  { n:26, name:'outline-neon',   fills:{ back:'#141B24', mid:'#141B24', front:'#141B24' },
         stroke:{ back:C.m, mid:C.c, front:C.o }, strokeW:10, bg:'space' },
  { n:27, name:'sunset-stars',   fills:{ back:C.o, mid:C.m, front:C.gold }, bg:'stars' },
  { n:28, name:'drop-shadow',    fills:{ back:C.m, mid:C.c, front:C.o }, shadow:true, bg:'stars' },
  { n:29, name:'echo',           fills:{ back:C.c, mid:C.o, front:C.gold }, echo:{ dx:-16, dy:12, color:C.m } },
  { n:30, name:'invert',         fills:{ back:C.m, mid:C.c, front:C.o }, bg:'white', shadow:true },
  { n:31, name:'vaporwave',      fills:{ back:C.m, mid:C.c, front:C.gold }, overlay:'scanlines', glow:true, bg:'space' },
  { n:32, name:'rgb-split',      fills:{ back:C.c, mid:C.white, front:C.o }, split:{ dx:14, dy:10, a:C.red, b:C.blue } },
  { n:33, name:'gameboy',        fills:{ back:C.g1, mid:C.g3, front:C.g4 }, overlay:'grid', bg:C.g2 },
  { n:34, name:'blood-orange',   fills:{ back:'#3A0D0D', mid:'#701A1A', front:C.o }, glow:true, bg:'maroon' },
  { n:35, name:'ice',            fills:{ back:{rad:[C.iceDk, C.navyIce]}, mid:{rad:[C.iceMd, '#4A80B8']}, front:{rad:['#FFFFFF', C.iceLt]} }, bg:'navy' },
  { n:36, name:'gold-foil',      fills:{ back:{lin:[C.goldDk, '#3A2508', 'd']}, mid:{lin:[C.gold, C.goldDk, 'v']}, front:{lin:['#FFE9A8', C.gold, 'h']} }, bg:'maroon' },
];

// ---------------- render ----------------
function renderVariant(v) {
  const defs = [], paint = {};
  const idFor = (slot, kind) => `${kind}${slot}${v.n}`;
  for (const slot of SLOTS) {
    const f = v.fills[slot];
    if (typeof f === 'string') { paint[slot] = f; continue; }
    if (f.lin) {
      const [c1, c2, dir] = f.lin;
      const xy = dir === 'h' ? [0, 0, 1, 0] : dir === 'd' ? [0, 0, 1, 1] : [0, 0, 0, 1];
      defs.push(`<linearGradient id="${idFor(slot, 'lin')}" x1="${xy[0]}" y1="${xy[1]}" x2="${xy[2]}" y2="${xy[3]}">
        <stop offset="0" stop-color="${c1}"/><stop offset="1" stop-color="${c2}"/></linearGradient>`);
      paint[slot] = `url(#${idFor(slot, 'lin')})`;
    } else if (f.rad) {
      const [c1, c2] = f.rad;
      defs.push(`<radialGradient id="${idFor(slot, 'rad')}" cx="0.35" cy="0.3" r="0.9">
        <stop offset="0" stop-color="${c1}"/><stop offset="1" stop-color="${c2}"/></radialGradient>`);
      paint[slot] = `url(#${idFor(slot, 'rad')})`;
    } else if (f.pat) {
      const [kind, c1, c2, size] = f.pat;
      let tile = '';
      if (kind === 'diag') tile = `<rect width="${size}" height="${size}" fill="${c2}"/><path d="M -${size} ${size} L ${size} -${size} M 0 ${size * 2} L ${size * 2} 0" stroke="${c1}" stroke-width="${size * 0.55}"/>`;
      if (kind === 'hlines') tile = `<rect width="${size}" height="${size}" fill="${c2}"/><rect width="${size}" height="${size * 0.45}" fill="${c1}"/>`;
      if (kind === 'cross') tile = `<rect width="${size}" height="${size}" fill="${c2}"/><path d="M ${size / 2} 0 V ${size} M 0 ${size / 2} H ${size}" stroke="${c1}" stroke-width="${size * 0.22}"/>`;
      if (kind === 'dots') tile = `<rect width="${size}" height="${size}" fill="${c2}"/><circle cx="${size / 2}" cy="${size / 2}" r="${size * 0.3}" fill="${c1}"/>`;
      if (kind === 'checker') tile = `<rect width="${size}" height="${size}" fill="${c1}"/><rect width="${size / 2}" height="${size / 2}" fill="${c2}"/><rect x="${size / 2}" y="${size / 2}" width="${size / 2}" height="${size / 2}" fill="${c2}"/>`;
      defs.push(`<pattern id="${idFor(slot, 'pat')}" width="${size}" height="${size}" patternUnits="userSpaceOnUse">${tile}</pattern>`);
      paint[slot] = `url(#${idFor(slot, 'pat')})`;
    }
  }
  const shapesMain = SLOTS.map((s) => shapeEl(s, paint[s], v.stroke ? { c: v.stroke[s], w: v.strokeW || 8 } : null)).join('\n  ');
  const shadowDef = v.shadow ? `<filter id="sh${v.n}" x="-30%" y="-30%" width="170%" height="170%">
      <feGaussianBlur in="SourceAlpha" stdDeviation="10"/>
      <feOffset dx="16" dy="16" result="off"/>
      <feComponentTransfer in="off" result="soft"><feFuncA type="linear" slope="0.5"/></feComponentTransfer>
      <feMerge><feMergeNode in="soft"/><feMergeNode in="SourceGraphic"/></feMerge>
    </filter>` : '';
  const glowDef = v.glow ? `<filter id="glow${v.n}" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="18"/></filter>` : '';

  const bg = v.bg === 'space' ? `<rect width="600" height="600" fill="${C.space}"/>`
    : v.bg === 'stars' ? `<rect width="600" height="600" fill="#050a10"/>${seededStars()}`
    : v.bg === 'white' ? `<rect width="600" height="600" fill="#f5f3ff"/>`
    : v.bg === 'navy' ? `<rect width="600" height="600" fill="#0A1A3A"/>`
    : v.bg === 'maroon' ? `<rect width="600" height="600" fill="#2A0A10"/>`
    : typeof v.bg === 'string' && v.bg.startsWith('#') ? `<rect width="600" height="600" fill="${v.bg}"/>`
    : '';

  let pre = '';
  if (v.echo) pre += `<g transform="translate(${v.echo.dx} ${v.echo.dy})" opacity="0.8">${shapesIn(v.echo.color)}</g>\n  `;
  if (v.split) {
    const { dx, dy, a: ca, b: cb } = v.split;
    pre += `<g transform="translate(${-dx} ${-dy})" style="mix-blend-mode:screen" opacity="0.85">${shapesIn(ca)}</g>\n  `;
    pre += `<g transform="translate(${dx} ${dy})" style="mix-blend-mode:screen" opacity="0.85">${shapesIn(cb)}</g>\n  `;
  }

  const overlay = v.overlay === 'scanlines'
    ? `<rect width="600" height="600" fill="url(#scan${v.n})" opacity="0.16"/>`
    : v.overlay === 'grid'
    ? `<rect width="600" height="600" fill="url(#grid${v.n})" opacity="0.25"/>`
    : '';
  const overlayDefs = v.overlay === 'scanlines'
    ? `<pattern id="scan${v.n}" width="600" height="6" patternUnits="userSpaceOnUse"><rect width="600" height="3" fill="#ffffff"/></pattern>`
    : v.overlay === 'grid'
    ? `<pattern id="grid${v.n}" width="12" height="12" patternUnits="userSpaceOnUse"><path d="M 12 0 V 12 M 0 12 H 12" stroke="#ffffff" stroke-width="0.8" opacity="0.4"/></pattern>`
    : '';

  return `<svg xmlns="http://www.w3.org/2000/svg" width="600" height="600" viewBox="0 0 600 600">
  <title>v${v.n} ${v.name} — LCG monogram</title>
  <defs>${defs.join('')}${overlayDefs}${shadowDef}${glowDef}</defs>
  ${bg}
  ${pre}
  <g${v.shadow ? ` filter="url(#sh${v.n})"` : ''}>
  ${shapesMain}
  </g>
  ${overlay}
</svg>\n`;
}

// ---------------- writers ----------------
mkdirSync(OUT, { recursive: true });
for (const v of VARIANTS) writeFileSync(`${OUT}v${String(v.n).padStart(2, '0')}-${v.name}.svg`, renderVariant(v));

const cells = VARIANTS.map((v) => `
  <svg x="${((v.n - 1) % 6) * 216 + 4}" y="${Math.floor((v.n - 1) / 6) * 226 + 30}"
       width="208" height="208" viewBox="0 0 600 600">${renderVariant(v)}</svg>
  <text x="${((v.n - 1) % 6) * 216 + 108}" y="${Math.floor((v.n - 1) / 6) * 226 + 222}"
        text-anchor="middle" fill="#8b949e" font-family="monospace" font-size="15">v${v.n} ${v.name}</text>`).join('\n');

writeFileSync(`${OUT}sheet.svg`, `<svg xmlns="http://www.w3.org/2000/svg" width="1300" height="1392" viewBox="0 0 1300 1392">
<rect width="1300" height="1392" fill="#1c2430"/>
<text x="16" y="24" fill="#8b949e" font-family="monospace" font-size="16">LCG monogram — 36 color/effect variants of logo-master.svg — pick one, tune in variant-gen.mjs</text>
${cells}
</svg>\n`);

console.log(`wrote ${OUT}sheet.svg + ${VARIANTS.length} variants → brand/variants/`);
