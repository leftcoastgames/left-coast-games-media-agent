#!/usr/bin/env node
// cloud-gen.mjs — wispy cloud variants on the v8 'earthy' atmosphere.
// Wisps = anisotropic fractal noise (fx ≪ fy → long thin horizontal streaks),
// thresholded to alpha (the −offset sets coverage: higher = sparser wisps),
// softened with a small blur. Everything except the cloud params is locked
// to v8 earthy.
//
// Usage:  node brand/tools/cloud-gen.mjs
// Output: brand/atmosphere/cloud-variants.svg   (labelled sheet — pick one)
//         brand/atmosphere/clouds/cN-name.svg   (clean standalone files)

import { writeFileSync, mkdirSync } from 'node:fs';
import { CX, CY, R, CYAN, ORANGE, BASE, coastPath } from './planet-shape.mjs';

const OUT = new URL('../atmosphere/', import.meta.url).pathname;

// v8 earthy — locked for this sweep
const BASE_ATMO = { blue:'#1b4fa0', ringW:13, ringBlur:9, ringOp:0.70, innerOp:0.60, smudge:1.4, sx:34, sy:22, shineOp:0.60 };

// the sweep: wispy cloud systems
// alpha law: gain × (R − cut) — cut = hard floor (true gaps below it),
// gain = contrast (cores slam to full white). R = turbulence channel 1.
const CLOUDS = [
  { n:1,  name:'silk',          seed:7,  fx:0.004,  fy:0.060, oct:2, cut:0.56, gain:6, soft:0.7, cloudOp:0.80 },
  { n:2,  name:'streaks',       seed:23, fx:0.006,  fy:0.050, oct:3, cut:0.54, gain:5, soft:0.6, cloudOp:0.85 },
  { n:3,  name:'feathers',      seed:3,  fx:0.005,  fy:0.070, oct:3, cut:0.58, gain:6, soft:0.8, cloudOp:0.75 },
  { n:4,  name:'cirrus',        seed:99, fx:0.003,  fy:0.080, oct:2, cut:0.60, gain:7, soft:0.9, cloudOp:0.80 },
  { n:5,  name:'veils',         seed:42, fx:0.008,  fy:0.040, oct:3, cut:0.50, gain:4, soft:0.9, cloudOp:0.70 },
  { n:6,  name:'combed',        seed:71, fx:0.007,  fy:0.055, oct:4, cut:0.55, gain:6, soft:0.6, cloudOp:0.85 },
  { n:7,  name:'sparse',        seed:5,  fx:0.005,  fy:0.060, oct:2, cut:0.62, gain:8, soft:0.8, cloudOp:0.90 },
  { n:8,  name:'dense',         seed:23, fx:0.006,  fy:0.045, oct:3, cut:0.48, gain:4, soft:0.7, cloudOp:0.90 },
  { n:9,  name:'long-streaks',  seed:13, fx:0.0025, fy:0.050, oct:3, cut:0.55, gain:6, soft:0.7, cloudOp:0.85 },
  { n:10, name:'soft-fibers',   seed:31, fx:0.010,  fy:0.065, oct:4, cut:0.56, gain:5, soft:0.8, cloudOp:0.75 },
  { n:11, name:'horizon-bands', seed:88, fx:0.0035, fy:0.100, oct:2, cut:0.57, gain:6, soft:0.7, cloudOp:0.80 },
  { n:12, name:'plume',         seed:61, fx:0.006,  fy:0.075, oct:4, cut:0.58, gain:6, soft:0.9, cloudOp:0.80 },
];

const land = coastPath(BASE.pts);
const landTransform = `rotate(${BASE.rot} ${CX} ${CY})`;

function planetInner(c) {
  const id = (s) => `${s}${c.n}`;
  const a = BASE_ATMO;
  return `
  <defs>
    <clipPath id="disc${id('c')}"><circle cx="${CX}" cy="${CY}" r="${R}"/></clipPath>
    <radialGradient id="shine${id('c')}" cx="${a.sx}%" cy="${a.sy}%" r="72%">
      <stop offset="0%" stop-color="#ffffff" stop-opacity="${a.shineOp}"/>
      <stop offset="22%" stop-color="#dff4ff" stop-opacity="${(a.shineOp * 0.55).toFixed(2)}"/>
      <stop offset="55%" stop-color="#9fdcff" stop-opacity="0"/>
    </radialGradient>
    <radialGradient id="inner${id('c')}" cx="50%" cy="50%" r="50%">
      <stop offset="72%" stop-color="${a.blue}" stop-opacity="0"/>
      <stop offset="100%" stop-color="${a.blue}" stop-opacity="${a.innerOp}"/>
    </radialGradient>
    <filter id="soft${id('c')}" x="-15%" y="-15%" width="130%" height="130%">
      <feGaussianBlur stdDeviation="${a.smudge}"/>
    </filter>
    <filter id="clouds${id('c')}" x="-20%" y="-20%" width="140%" height="140%">
      <feTurbulence type="fractalNoise" baseFrequency="${c.fx} ${c.fy}" numOctaves="${c.oct}" seed="${c.seed}"/>
      <feColorMatrix type="matrix" values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  ${c.gain} 0 0 0 ${(-c.gain * c.cut).toFixed(2)}"/>
      <feGaussianBlur stdDeviation="${c.soft}"/>
    </filter>
    <filter id="ring${id('c')}" x="-40%" y="-40%" width="180%" height="180%">
      <feGaussianBlur stdDeviation="${a.ringBlur}"/>
    </filter>
  </defs>
  <g filter="url(#soft${id('c')})">
    <g clip-path="url(#disc${id('c')})">
      <circle cx="${CX}" cy="${CY}" r="${R}" fill="${CYAN}"/>
      <path d="${land}" fill="${ORANGE}" transform="rotate(${BASE.rot} ${CX} ${CY})"/>
      <rect width="512" height="512" filter="url(#clouds${id('c')})" opacity="${c.cloudOp}"/>
      <circle cx="${CX}" cy="${CY}" r="${R}" fill="url(#shine${id('c')})"/>
      <circle cx="${CX}" cy="${CY}" r="${R}" fill="url(#inner${id('c')})"/>
    </g>
  </g>
  <circle cx="${CX}" cy="${CY}" r="${R + a.ringW / 2}" fill="none" stroke="${a.blue}"
          stroke-width="${a.ringW}" opacity="${a.ringOp}" filter="url(#ring${id('c')})"/>`;
}

function standalone(c) {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512" viewBox="0 0 512 512">
  <title>c${c.n} ${c.name} — wispy clouds on v8 earthy</title>
  ${planetInner(c)}
</svg>\n`;
}

mkdirSync(new URL('../atmosphere/clouds/', import.meta.url).pathname, { recursive: true });
for (const c of CLOUDS) writeFileSync(`${OUT}clouds/c${c.n}-${c.name}.svg`, standalone(c));

const cells = CLOUDS.map((c) => `
  <svg x="${((c.n - 1) % 4) * 320 + 4}" y="${Math.floor((c.n - 1) / 4) * 336 + 34}"
       width="300" height="300" viewBox="0 0 512 512">${planetInner(c)}</svg>
  <text x="${((c.n - 1) % 4) * 320 + 154}" y="${Math.floor((c.n - 1) / 4) * 336 + 322}"
        text-anchor="middle" fill="#8b949e" font-family="monospace" font-size="17">c${c.n} ${c.name}</text>`).join('\n');

writeFileSync(`${OUT}cloud-variants.svg`, `<svg xmlns="http://www.w3.org/2000/svg" width="1288" height="1012" viewBox="0 0 1288 1012">
<defs></defs>
<rect width="1288" height="1012" fill="#1c2430"/>
<text x="16" y="26" fill="#8b949e" font-family="monospace" font-size="16">wispy cloud sweep on v8 earthy — pick a number, tune its line in cloud-gen.mjs</text>
${cells}
</svg>\n`);

console.log(`wrote ${OUT}cloud-variants.svg + ${CLOUDS.length} standalone cloud variants → brand/atmosphere/clouds/`);
