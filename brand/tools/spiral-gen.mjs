#!/usr/bin/env node
// spiral-gen.mjs — cyclonic cloud systems for the v8 'earthy' planet.
// Storms are DRAWN as logarithmic-spiral arms (the flow), then torn into
// cloud by blur → wind displacement (feDisplacementMap) → texture multiply
// → the alpha law. Structure first, fuzz second — no straight noise bands.
//
// Usage:  node brand/tools/spiral-gen.mjs
// Output: brand/atmosphere/spiral-variants.svg  (labelled sheet — pick one)
//         brand/atmosphere/storms/sN-name.svg   (clean standalone files)

import { writeFileSync, mkdirSync } from 'node:fs';
import { CX, CY, R, CYAN, ORANGE, BASE, coastPath } from './planet-shape.mjs';

const OUT = new URL('../atmosphere/', import.meta.url).pathname;

const land = coastPath(BASE.pts);
const landTransform = `rotate(${BASE.rot} ${CX} ${CY})`;

// log spiral arm: r = r0 · e^(b·θ), θ over `turns` turns from rotDeg
function spiralPath(st, arm) {
  const steps = 64, armOff = (arm * 360) / st.arms;
  let d = '';
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const th = (st.rot + armOff) * Math.PI / 180 + t * st.turns * 2 * Math.PI;
    const r = st.r0 * Math.exp(st.b * th);
    const x = st.cx + r * Math.cos(th), y = st.cy + r * Math.sin(th);
    d += (i === 0 ? 'M ' : 'L ') + x.toFixed(1) + ' ' + y.toFixed(1) + ' ';
  }
  return d.trim();
}

// the storm's own filter: soften bands → warp by wind → texture → white+alpha
function stormFilter(v, si) {
  const id = `st${v.n}_${si}`;
  return `
    <filter id="${id}" x="-60%" y="-60%" width="220%" height="220%">
      <feGaussianBlur in="SourceGraphic" stdDeviation="${stormAt(v, si).blur}" result="bands"/>
      <feTurbulence type="fractalNoise" baseFrequency="${stormAt(v, si).wfx} ${stormAt(v, si).wfy}" numOctaves="3" seed="${v.seed + si * 13}" result="wind"/>
      <feDisplacementMap in="bands" in2="wind" scale="${stormAt(v, si).warp}" xChannelSelector="R" yChannelSelector="G" result="warped"/>
      <feTurbulence type="fractalNoise" baseFrequency="${v.tfx} ${v.tfy}" numOctaves="4" seed="${v.seed + 31}" result="puff"/>
      <feColorMatrix in="puff" type="matrix" values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  ${v.tgain} 0 0 0 ${v.tOff}" result="puffA"/>
      <feComposite in="warped" in2="puffA" operator="arithmetic"
                   k1="${v.texMix}" k2="${(1 - v.texMix).toFixed(2)}" k3="0" k4="0" result="textured"/>
      <feColorMatrix in="textured" type="matrix"
                     values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  ${v.gain} 0 0 0 ${v.cutOff}"/>
    </filter>`;
}

// storm lookup (filter defs can't see loop vars, so bind via closures instead)

function stormPaths(v) {
  let out = '';
  v.storms.forEach((st, si) => {
    for (let a = 0; a < st.arms; a++) {
      out += `<path d="${spiralPath(st, a)}" fill="none" stroke="#ffffff" stroke-width="${st.width}" stroke-linecap="round"/>`;
    }
    if (st.tail) out += `<path d="${st.tail}" fill="none" stroke="#ffffff" stroke-width="${st.width * 0.8}" stroke-linecap="round"/>`;
  });
  return out;
}

function bandsPath(v) {
  if (!v.bands) return '';
  return v.bands.map((b) =>
    `<path d="M -60 ${b.y} C 170 ${b.y + b.wob} 340 ${b.y - b.wob} 572 ${b.y}" fill="none"
       stroke="#ffffff" stroke-width="${b.w}" opacity="${b.op}" stroke-linecap="round"/>`).join('\n  ');
}

const hazeRect = (v) => (v.haze ? `<rect width="512" height="512" filter="url(#haze${v.n})" opacity="${v.haze}"/>` : '');
const hazeFilter = (v) => (v.haze ? `
    <filter id="haze${v.n}" x="-20%" y="-20%" width="140%" height="140%">
      <feTurbulence type="fractalNoise" baseFrequency="0.006 0.05" numOctaves="3" seed="${v.seed + 77}"/>
      <feColorMatrix type="matrix" values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  0.9 0.9 0.9 0 -1.1"/>
    </filter>` : '');

function variantInner(v) {
  const filterDefs = v.storms.map((_, si) => stormFilter(v, si)).join('');
  const stormGroups = v.storms.map((_, si) =>
    `<g filter="url(#st${v.n}_${si})">${stormPaths(v)}</g>`).join('\n  ');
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
    <filter id="softv${v.n}" x="-15%" y="-15%" width="130%" height="130%">
      <feGaussianBlur stdDeviation="${EARTHY.smudge}"/>
    </filter>
    <filter id="ringv${v.n}" x="-40%" y="-40%" width="180%" height="180%">
      <feGaussianBlur stdDeviation="${EARTHY.ringBlur}"/>
    </filter>${hazeFilter(v)}${filterDefs}
  </defs>
  <g filter="url(#softv${v.n})">
    <g clip-path="url(#disc${v.n})">
      <circle cx="${CX}" cy="${CY}" r="${R}" fill="${CYAN}"/>
      <path d="${land}" fill="${ORANGE}" transform="${`rotate(${BASE.rot} ${CX} ${CY})`}"/>
      ${hazeRect(v)}
      ${stormGroups}
      <circle cx="${CX}" cy="${CY}" r="${R}" fill="url(#shine${v.n})"/>
      <circle cx="${CX}" cy="${CY}" r="${R}" fill="url(#inner${v.n})"/>
    </g>
  </g>
  <circle cx="${CX}" cy="${CY}" r="${R + v.ringW / 2}" fill="none" stroke="${v.blue}"
          stroke-width="${v.ringW}" opacity="${v.ringOp}" filter="url(#ringv${v.n})"/>`;
}

// v8 earthy is the locked atmosphere; every variant inherits its ring/soft/ring
const EARTHY = { blue:'#1b4fa0', ringW:13, ringBlur:9, ringOp:0.70, innerOp:0.60, smudge:1.4, sx:34, sy:22, shineOp:0.60 };
function stormAt(v, si) { return v.storms[si]; }

mkdirSync(new URL('../atmosphere/storms/', import.meta.url).pathname, { recursive: true });

// 12 storm systems — every entry overrides the earthy defaults it needs
const VARIANTS = [
  { n:1,  name:'single-cyclone', storms:[{cx:165,cy:165,r0:9,b:0.20,turns:1.9,rot:0,width:44,blur:10,warp:70,arms:2,wfx:0.012,wfy:0.012}], seed:5 },
  { n:2,  name:'double-cyclone', storms:[
      {cx:165,cy:155,r0:9, b:0.20,turns:1.8,rot:0,  width:44,blur:10,warp:70,arms:2,wfx:0.012,wfy:0.012},
      {cx:330,cy:385,r0:6, b:0.22,turns:1.5,rot:40, width:34,blur:8, warp:55,arms:1,wfx:0.013,wfy:0.013}], seed:17 },
  { n:3,  name:'triple-arm',     storms:[{cx:175,cy:195,r0:8, b:0.14,turns:2.4,rot:0,  width:40,blur:9, warp:60,arms:3,wfx:0.010,wfy:0.010}], seed:29 },
  { n:4,  name:'bands-swirl',    bands:[{y:170,w:42,op:0.15},{y:330,w:36,op:0.13}],
          storms:[{cx:170,cy:240,r0:9, b:0.18,turns:1.8,rot:0,  width:44,blur:10,warp:70,arms:2,wfx:0.011,wfy:0.011}], seed:41 },
  { n:5,  name:'eye',            storms:[{cx:170,cy:180,r0:34,b:0.24,turns:1.6,rot:0,  width:38,blur:11,warp:75,arms:2,wfx:0.012,wfy:0.012}], seed:53 },
  { n:6,  name:'long-sweep',     storms:[{cx:150,cy:190,r0:6, b:0.10,turns:3.1,rot:0,  width:50,blur:10,warp:80,arms:1,wfx:0.011,wfy:0.011}], seed:61 },
  { n:7,  name:'twins',          storms:[
      {cx:150,cy:150,r0:7, b:0.20,turns:1.6,rot:0,   width:38,blur:9, warp:60,arms:2,wfx:0.012,wfy:0.012},
      {cx:320,cy:390,r0:6, b:0.20,turns:1.5,rot:120,width:34,blur:9, warp:55,arms:2,wfx:0.012,wfy:0.012}], seed:71 },
  { n:8,  name:'hurricane',      blue:'#0a2f6e', innerOp:0.75, ringW:16, ringBlur:12, ringOp:0.85,
          storms:[{cx:190,cy:230,r0:7, b:0.26,turns:2.0,rot:0,  width:55,blur:12,warp:90,arms:2,wfx:0.011,wfy:0.011}], seed:83 },
  { n:9,  name:'loose-swirl',    storms:[{cx:165,cy:185,r0:10,b:0.12,turns:1.5,rot:0,  width:48,blur:8, warp:45,arms:1,wfx:0.010,wfy:0.010}], seed:97 },
  { n:10, name:'storm-front',    tail:'M 300 430 C 380 400 450 360 540 330',
          storms:[{cx:160,cy:170,r0:9, b:0.20,turns:1.8,rot:0,  width:44,blur:10,warp:70,arms:2,wfx:0.012,wfy:0.012}], seed:103 },
  { n:11, name:'great-spot',     storms:[{cx:210,cy:310,r0:26,b:0.30,turns:2.2,rot:90,width:36,blur:13,warp:60,arms:1,wfx:0.011,wfy:0.011}], seed:113 },
  { n:12, name:'global-swirl',   storms:[{cx:256,cy:240,r0:6, b:0.16,turns:2.6,rot:0,  width:60,blur:11,warp:70,arms:3,wfx:0.010,wfy:0.010}], seed:127 },
];
// every variant inherits the v8 earthy shell; entries override what they need
const V = VARIANTS.map((v) => ({ ringW:13, ringBlur:9, ringOp:0.7, smudge:1.4, sx:34, sy:22,
  shineOp:0.6, innerOp:0.6, blue:'#1b4fa0', op:0.85, texMix:0.55, tgain:1.5, tOff:-1.2,
  gain:2.5, cutOff:-0.25, tfx:0.014, tfy:0.014, ...v }));

const sheet = `<svg xmlns="http://www.w3.org/2000/svg" width="1288" height="1012" viewBox="0 0 1288 1012">
<rect width="1288" height="1012" fill="#1c2430"/>
<text x="16" y="26" fill="#8b949e" font-family="monospace" font-size="16">cyclonic systems on v8 earthy — pick a storm, tune its line in spiral-gen.mjs</text>
${V.map((v) => `
  <svg x="${((v.n - 1) % 4) * 320 + 4}" y="${Math.floor((v.n - 1) / 4) * 336 + 34}"
       width="300" height="300" viewBox="0 0 512 512">${variantInner(v)}</svg>
  <text x="${((v.n - 1) % 4) * 320 + 154}" y="${Math.floor((v.n - 1) / 4) * 336 + 322}"
        text-anchor="middle" fill="#8b949e" font-family="monospace" font-size="17">s${v.n} ${v.name}</text>`).join('\n')}
</svg>\n`;
writeFileSync(`${OUT}spiral-variants.svg`, sheet);

const sdir = new URL('../atmosphere/storms/', import.meta.url).pathname;
for (const v of V) {
  writeFileSync(`${sdir}s${v.n}-${v.name}.svg`,
    `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512" viewBox="0 0 512 512">
  <title>s${v.n} ${v.name} — cyclonic clouds on v8 earthy</title>
  ${variantInner(v)}
</svg>\n`);
}

console.log(`wrote ${OUT}spiral-variants.svg + ${V.length} storm systems → brand/atmosphere/storms/`);
