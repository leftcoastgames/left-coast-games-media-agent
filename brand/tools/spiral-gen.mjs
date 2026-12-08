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

function armPaths(v, si) {
  const st = stormAt(v, si);
  let out = '';
  for (let a = 0; a < st.arms; a++) {
    out += `<path d="${spiralPath(st, a)}" fill="none" stroke="#ffffff" stroke-width="${st.width}" stroke-linecap="round"/>`;
  }
  if (st.tail) out += `<path d="${st.tail}" fill="none" stroke="#ffffff" stroke-width="${st.width * 0.8}" stroke-linecap="round"/>`;
  return out;
}

// the storm's own filter: bands → wind warp → clump multiply → grain feather
// → translucent alpha cap. The arm is a DENSITY FIELD, not a paint stroke:
// k2 stays tiny so the solid band never survives the texture multiply.
function stormFilter(v, si) {
  const id = `st${v.n}_${si}`;
  return `
    <filter id="${id}" x="-60%" y="-60%" width="220%" height="220%">
      <feGaussianBlur in="SourceGraphic" stdDeviation="${stormAt(v, si).blur}" result="bands"/>
      <feTurbulence type="fractalNoise" baseFrequency="${stormAt(v, si).wfx} ${stormAt(v, si).wfy}" numOctaves="3" seed="${v.seed + si * 13}" result="wind"/>
      <feDisplacementMap in="bands" in2="wind" scale="${stormAt(v, si).warp}" xChannelSelector="R" yChannelSelector="G" result="warped"/>
      <feTurbulence type="fractalNoise" baseFrequency="${v.dfx} ${v.dfy}" numOctaves="2" seed="${v.seed + 47}" result="dens"/>
      <feColorMatrix in="dens" type="matrix" values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  ${v.dGain} 0 0 0 ${v.dOff}" result="densA"/>
      <feComposite in="warped" in2="densA" operator="arithmetic" k1="1" k2="0.05" result="densed"/>
      <feTurbulence type="fractalNoise" baseFrequency="${v.clumpfx} ${v.clumpfy}" numOctaves="3" seed="${v.seed + 31}" result="clump"/>
      <feColorMatrix in="clump" type="matrix" values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  ${v.clumpGain} 0 0 0 ${v.clumpOff}" result="clumpA"/>
      <feComposite in="densed" in2="clumpA" operator="arithmetic" k1="1" k2="0.1" result="clumped"/>
      <feTurbulence type="fractalNoise" baseFrequency="${v.grainfx} ${v.grainfy}" numOctaves="2" seed="${v.seed + 59}" result="grain"/>
      <feColorMatrix in="grain" type="matrix" values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  ${v.grainGain} 0 0 0 ${v.grainOff}" result="grainA"/>
      <feComposite in="clumped" in2="grainA" operator="arithmetic" k1="0.85" k2="0.15" result="textured"/>
      <feColorMatrix in="textured" type="matrix"
                     values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  ${v.alphaGain} 0 0 0 ${v.alphaOff}"/>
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
  const filterDefs = v.storms.map((st, si) => {
    // per-storm radial density fade: dense near the storm, thinning on the tail
    const fade = `
    <mask id="fade${v.n}_${si}" maskUnits="userSpaceOnUse" x="0" y="0" width="512" height="512">
      <rect width="512" height="512" fill="url(#fadeGrad${v.n}_${si})"/>
    </mask>
    <radialGradient id="fadeGrad${v.n}_${si}" gradientUnits="userSpaceOnUse"
                    cx="${st.cx}" cy="${st.cy}" r="${st.reach || 230}">
      <stop offset="0%" stop-color="#fff"/>
      <stop offset="${(v.fadeInner * 100).toFixed(0)}%" stop-color="#fff"/>
      <stop offset="100%" stop-color="#999"/>
    </radialGradient>`;
    return stormFilter(v, si) + fade;
  }).join('');
  const armLayer = (st, si, extra) =>
    `<g mask="url(#fade${v.n}_${si})"><g ${extra}>${armPaths(v, si)}</g></g>`;
  const stormLayers = v.storms.map((st, si) => `
  ${armLayer(st, si, `opacity="${v.haloOp}" filter="url(#halo${v.n})"`)}
  ${armLayer(st, si, `opacity="${v.gOp}" filter="url(#st${v.n}_${si})"`)}`).join('\n');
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
    </filter>
    <filter id="halo${v.n}" x="-60%" y="-60%" width="220%" height="220%">
      <feGaussianBlur stdDeviation="${v.haloBlur}"/>
    </filter>${hazeFilter(v)}${filterDefs}
  </defs>
  <g filter="url(#softv${v.n})">
    <g clip-path="url(#disc${v.n})">
      <circle cx="${CX}" cy="${CY}" r="${R}" fill="${CYAN}"/>
      <path d="${land}" fill="${ORANGE}" transform="${`rotate(${BASE.rot} ${CX} ${CY})`}"/>
      ${hazeRect(v)}
      ${stormLayers}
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
  { n:1,  name:'single-cyclone', gOp:0.65, haloOp:0.20, storms:[{cx:165,cy:165,r0:9,b:0.20,turns:1.9,rot:0,width:36,blur:22,warp:80,arms:2,wfx:0.012,wfy:0.012}], seed:5 },
  { n:2,  name:'double-cyclone', gOp:0.70, haloOp:0.18, storms:[
      {cx:165,cy:155,r0:9,b:0.20,turns:1.8,rot:0,width:32,blur:20,warp:80,arms:2,wfx:0.012,wfy:0.012},
      {cx:330,cy:385,r0:6,b:0.22,turns:1.5,rot:40,width:26,blur:16,warp:60,arms:1,wfx:0.013,wfy:0.013}], seed:17 },
  { n:3,  name:'triple-arm',     gOp:0.60, haloOp:0.20, storms:[{cx:175,cy:195,r0:8,b:0.14,turns:2.4,rot:0,width:30,blur:19,warp:70,arms:3,wfx:0.010,wfy:0.010}], seed:29 },
  { n:4,  name:'bands-swirl',    gOp:0.60, haloOp:0.22, bands:[{y:170,w:42,op:0.15},{y:330,w:36,op:0.13}],
          storms:[{cx:170,cy:240,r0:9,b:0.18,turns:1.8,rot:0,width:36,blur:20,warp:80,arms:2,wfx:0.011,wfy:0.011}], seed:41 },
  { n:5,  name:'eye',            gOp:0.60, haloOp:0.22, storms:[{cx:170,cy:180,r0:34,b:0.24,turns:1.6,rot:0,width:32,blur:24,warp:85,arms:2,wfx:0.012,wfy:0.012}], seed:53 },
  { n:6,  name:'long-sweep',     gOp:0.70, haloOp:0.25, storms:[{cx:150,cy:190,r0:6,b:0.10,turns:3.1,rot:0,width:42,blur:26,warp:90,arms:1,wfx:0.011,wfy:0.011,reach:300}], seed:61 },
  { n:7,  name:'twins',          gOp:0.75, haloOp:0.16, storms:[
      {cx:150,cy:150,r0:7,b:0.20,turns:1.6,rot:0,width:28,blur:18,warp:70,arms:2,wfx:0.012,wfy:0.012},
      {cx:320,cy:390,r0:6,b:0.20,turns:1.5,rot:120,width:26,blur:16,warp:60,arms:2,wfx:0.012,wfy:0.012}], seed:71 },
  { n:8,  name:'hurricane',      blue:'#0a2f6e', innerOp:0.75, ringW:16, ringBlur:12, ringOp:0.85, gOp:0.70, haloOp:0.30,
          storms:[{cx:190,cy:230,r0:7,b:0.26,turns:2.0,rot:0,width:46,blur:26,warp:100,arms:2,wfx:0.011,wfy:0.011}], seed:83 },
  { n:9,  name:'loose-swirl',    gOp:0.70, haloOp:0.15, storms:[{cx:165,cy:185,r0:10,b:0.12,turns:1.5,rot:0,width:38,blur:16,warp:50,arms:1,wfx:0.010,wfy:0.010}], seed:97 },
  { n:10, name:'storm-front',    tail:'M 300 430 C 380 400 450 360 540 330', gOp:0.65, haloOp:0.20,
          storms:[{cx:160,cy:170,r0:9,b:0.20,turns:1.8,rot:0,width:36,blur:20,warp:80,arms:2,wfx:0.012,wfy:0.012}], seed:103 },
  { n:11, name:'great-spot',     gOp:0.60, haloOp:0.24, storms:[{cx:210,cy:310,r0:26,b:0.30,turns:2.2,rot:90,width:30,blur:23,warp:70,arms:1,wfx:0.011,wfy:0.011,reach:180}], seed:113 },
  { n:12, name:'global-swirl',   gOp:0.65, haloOp:0.28, storms:[{cx:256,cy:240,r0:6,b:0.16,turns:2.6,rot:0,width:52,blur:22,warp:80,arms:3,wfx:0.010,wfy:0.010}], seed:127 },
];
// every variant inherits the v8 earthy shell + material defaults; entries override
const V = VARIANTS.map((v) => ({ ringW:13, ringBlur:9, ringOp:0.7, smudge:1.4, sx:34, sy:22,
  shineOp:0.6, innerOp:0.6, blue:'#1b4fa0', op:0.85, tfx:0.014, tfy:0.014,
  clumpfx:0.018, clumpfy:0.030, clumpGain:3.0, clumpOff:-0.90,
  grainfx:0.050, grainfy:0.090, grainGain:2.6, grainOff:-1.00,
  dfx:0.005, dfy:0.008, dGain:5.0, dOff:-1.20,
  fadeInner:0.3, fadeOuter:0.6, reach:230,
  alphaGain:1.3, alphaOff:-0.05, haloBlur:34, haloOp:0.20, gOp:0.65, ...v }));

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
