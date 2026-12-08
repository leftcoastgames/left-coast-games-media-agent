#!/usr/bin/env node
// atmosphere-gen.mjs — the blue-marble layer on the locked horn base.
// Wispy clouds (procedural feTurbulence), planetshine (light-point gradients),
// atmosphere (deep-blue limb shading + outer glow ring), smudge (softens the
// whole render — no crisp vector edges). This full-effect version is THE logo
// for every use; a flat simplified variant only if a size proves it necessary.
//
// Usage:  node brand/tools/atmosphere-gen.mjs
// Output: brand/atmosphere/variants.svg   (labelled 8-cell sheet — pick one)
//         brand/atmosphere/atmo-vN.svg    (clean standalone files)

import { writeFileSync, mkdirSync } from 'node:fs';
import { CX, CY, R, CYAN, ORANGE, BASE, coastPath } from './planet-shape.mjs';

const OUT = new URL('../atmosphere/', import.meta.url).pathname;

const VARIANTS = [
  { n:1, label:'balanced',   blue:'#0a3d91', ringW:12, ringBlur:8,  ringOp:0.70, innerOp:0.55, smudge:1.1, sx:30, sy:25, shineOp:0.50, seed:7,  fx:0.011, fy:0.028, oct:4, cloudOp:0.50 },
  { n:2, label:'heavy-atmo', blue:'#0a2f6e', ringW:18, ringBlur:12, ringOp:0.85, innerOp:0.75, smudge:1.8, sx:32, sy:26, shineOp:0.45, seed:7,  fx:0.011, fy:0.028, oct:4, cloudOp:0.55 },
  { n:3, label:'light',      blue:'#0d47a1', ringW:9,  ringBlur:5,  ringOp:0.50, innerOp:0.35, smudge:0.6, sx:30, sy:24, shineOp:0.55, seed:7,  fx:0.011, fy:0.028, oct:4, cloudOp:0.32 },
  { n:4, label:'cyan-blue',  blue:'#0d4f9e', ringW:14, ringBlur:9,  ringOp:0.70, innerOp:0.60, smudge:1.3, sx:50, sy:12, shineOp:0.60, seed:42, fx:0.012, fy:0.030, oct:3, cloudOp:0.50 },
  { n:5, label:'streaky',    blue:'#0a3d91', ringW:12, ringBlur:8,  ringOp:0.65, innerOp:0.55, smudge:1.5, sx:28, sy:30, shineOp:0.45, seed:3,  fx:0.005, fy:0.045, oct:4, cloudOp:0.68 },
  { n:6, label:'clear',      blue:'#0d47a1', ringW:10, ringBlur:6,  ringOp:0.55, innerOp:0.40, smudge:0.8, sx:26, sy:22, shineOp:0.75, seed:11, fx:0.011, fy:0.028, oct:4, cloudOp:0.18 },
  { n:7, label:'dramatic',   blue:'#081f4d', ringW:20, ringBlur:14, ringOp:0.90, innerOp:0.85, smudge:2.4, sx:30, sy:26, shineOp:0.40, seed:99, fx:0.008, fy:0.036, oct:5, cloudOp:0.60 },
  { n:8, label:'earthy',     blue:'#1b4fa0', ringW:13, ringBlur:9,  ringOp:0.70, innerOp:0.60, smudge:1.4, sx:34, sy:22, shineOp:0.60, seed:23, fx:0.009, fy:0.033, oct:4, cloudOp:0.58 },
];

const land = coastPath(BASE.pts);
const landTransform = `rotate(${BASE.rot} ${CX} ${CY})`;

function variantInner(v) {
  const id = (s) => `${s}${v.n}`;
  return `
  <defs>
    <clipPath id="disc${v.n}"><circle cx="${CX}" cy="${CY}" r="${R}"/></clipPath>
    <radialGradient id="shine${v.n}" cx="${v.sx}%" cy="${v.sy}%" r="72%">
      <stop offset="0%" stop-color="#ffffff" stop-opacity="${v.shineOp}"/>
      <stop offset="22%" stop-color="#dff4ff" stop-opacity="${(v.shineOp * 0.55).toFixed(2)}"/>
      <stop offset="55%" stop-color="#9fdcff" stop-opacity="0"/>
    </radialGradient>
    <radialGradient id="inner${v.n}" cx="50%" cy="50%" r="50%">
      <stop offset="72%" stop-color="${v.blue}" stop-opacity="0"/>
      <stop offset="100%" stop-color="${v.blue}" stop-opacity="${v.innerOp}"/>
    </radialGradient>
    <filter id="soft${v.n}" x="-15%" y="-15%" width="130%" height="130%">
      <feGaussianBlur stdDeviation="${v.smudge}"/>
    </filter>
    <filter id="clouds${v.n}" x="-20%" y="-20%" width="140%" height="140%">
      <feTurbulence type="fractalNoise" baseFrequency="${v.fx} ${v.fy}" numOctaves="${v.oct}" seed="${v.seed}"/>
      <feColorMatrix type="matrix" values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  0.9 0.9 0.9 0 -1.1"/>
    </filter>
    <filter id="ring${v.n}" x="-40%" y="-40%" width="180%" height="180%">
      <feGaussianBlur stdDeviation="${v.ringBlur}"/>
    </filter>
  </defs>
  <g filter="url(#soft${v.n})">
    <g clip-path="url(#disc${v.n})">
      <circle cx="${CX}" cy="${CY}" r="${R}" fill="${CYAN}"/>
      <path d="${land}" fill="${ORANGE}" transform="${landTransform}"/>
      <rect width="512" height="512" filter="url(#clouds${v.n})" opacity="${v.cloudOp}"/>
      <circle cx="${CX}" cy="${CY}" r="${R}" fill="url(#shine${v.n})"/>
      <circle cx="${CX}" cy="${CY}" r="${R}" fill="url(#inner${v.n})"/>
    </g>
  </g>
  <circle cx="${CX}" cy="${CY}" r="${R + v.ringW / 2}" fill="none" stroke="${v.blue}"
          stroke-width="${v.ringW}" opacity="${v.ringOp}" filter="url(#ring${v.n})"/>`;
}

function standalone(v) {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512" viewBox="0 0 512 512">
  <title>v${v.n} ${v.label} — Left Coast Games planet</title>
  ${variantInner(v)}
</svg>\n`;
}

mkdirSync(OUT, { recursive: true });
for (const v of VARIANTS) writeFileSync(`${OUT}atmo-v${v.n}.svg`, standalone(v));

const cells = VARIANTS.map((v) => `
  <svg x="${((v.n - 1) % 4) * 320 + 4}" y="${Math.floor((v.n - 1) / 4) * 336 + 34}"
       width="300" height="300" viewBox="0 0 512 512">${variantInner(v)}</svg>
  <text x="${((v.n - 1) % 4) * 320 + 154}" y="${Math.floor((v.n - 1) / 4) * 336 + 322}"
        text-anchor="middle" fill="#8b949e" font-family="monospace" font-size="17">v${v.n} ${v.label}</text>`).join('\n');

writeFileSync(`${OUT}variants.svg`, `<svg xmlns="http://www.w3.org/2000/svg" width="1288" height="700" viewBox="0 0 1288 700">
<rect width="1288" height="700" fill="#1c2430"/>
<text x="16" y="26" fill="#8b949e" font-family="monospace" font-size="16">pick a number — tune its numbers in atmosphere-gen.mjs</text>
${cells}
</svg>\n`);

console.log(`wrote ${OUT}variants.svg + ${VARIANTS.length} standalone atmo variants → brand/atmosphere/`);
