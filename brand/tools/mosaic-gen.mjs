#!/usr/bin/env node
// mosaic-gen.mjs — mosaic band variants for the L/C/G square monogram.
// The letters are BANDS that tile the square completely (no gaps):
//   G (back)  = fills the whole square           → interior + right band
//   C (middle)= top band + left band             → hidden under L on the left
//   L (front) = left band + bottom band
// The G crossbar survives as an accent stripe (bar) — gold default.
//
// Usage:  node brand/tools/mosaic-gen.mjs
// Output: brand/monogram/mosaic-variants.svg   (labelled sheet — pick one)
//         brand/monogram/mN-name.svg           (clean standalone files)

import { writeFileSync, mkdirSync } from 'node:fs';

const OUT = new URL('../monogram/', import.meta.url).pathname;
const O = 40, S = 432, B = 108;              // origin, square size, band width
const rows = [O, O + B, O + 2 * B, O + 3 * B]; // band origins: 40,148,256,364

const MOSAICS = [
  { n:1,  name:'classic',    L:'#F72585', C:'#2DE1FC', G:'#FF6C11', bar:'#ffd76e', barY:296, barH:28 },
  { n:2,  name:'cyan-L',     L:'#2DE1FC', C:'#F72585', G:'#FF6C11', bar:'#f5f3ff', barY:296, barH:28 },
  { n:3,  name:'cyan-G',     L:'#F72585', C:'#FF6C11', G:'#2DE1FC', bar:'#f5f3ff', barY:296, barH:28 },
  { n:4,  name:'bevel',      L:'#F72585', C:'#2DE1FC', G:'#FF6C11', bar:'#ffd76e', barY:296, barH:28, bevel:true },
  { n:5,  name:'thin-bar',   L:'#F72585', C:'#2DE1FC', G:'#FF6C11', bar:'#ffd76e', barY:300, barH:20 },
  { n:6,  name:'two-color',  L:'#F72585', C:'#F72585', G:'#FF6C11', bar:'#2DE1FC', barY:296, barH:28 },
  { n:7,  name:'dark',       L:'#f5f3ff', C:'#2DE1FC', G:'#0F0E17', bar:'#F72585', barY:296, barH:28 },
  { n:8,  name:'rounded',    L:'#F72585', C:'#2DE1FC', G:'#FF6C11', bar:'#ffd76e', barY:296, barH:28, round:44 },
  { n:9,  name:'split-bar',  L:'#F72585', C:'#2DE1FC', G:'#FF6C11',
          bars:[{x:256, y:296, w:96, h:28},{x:372, y:296, w:100, h:28}] },
  { n:10, name:'earth-tone', L:'#ff8800', C:'#00e5c7', G:'#1b4fa0', bar:'#f5f3ff', barY:296, barH:28 },
  { n:11, name:'grad',       L:'#F72585', C:'#2DE1FC', G:'#FF6C11', bar:'#ffd76e', barY:296, barH:28, grad:true },
  { n:12, name:'wide-L',     L:'#F72585', C:'#2DE1FC', G:'#FF6C11', bar:'#ffd76e', barY:296, barH:28, wideL:150 },
];

function mixc(a, b, t) {
  const pa = parseInt(a.slice(1), 16), pb = parseInt(b.slice(1), 16);
  const c = [16, 8, 0].map((sh) => Math.round(((pa >> sh) & 255) + (((pb >> sh) & 255) - ((pa >> sh) & 255)) * t));
  return '#' + c.map((x) => x.toString(16).padStart(2, '0')).join('');
}

function mosaicInner(m) {
  const lw = m.wideL || B;
  const grad = m.grad ? `
    <defs>
      <linearGradient id="gL${m.n}" x1="0" y1="0" x2="1" y2="0">
        <stop offset="0%" stop-color="${mixc(m.L, '#ffffff', 0.35)}"/>
        <stop offset="100%" stop-color="${mixc(m.L, '#12071F', 0.55)}"/>
      </linearGradient>
      <linearGradient id="gC${m.n}" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="${mixc(m.C, '#ffffff', 0.3)}"/>
        <stop offset="100%" stop-color="${mixc(m.C, '#12071F', 0.5)}"/>
      </linearGradient>
      <linearGradient id="gG${m.n}" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="${mixc(m.G, '#ffffff', 0.25)}"/>
        <stop offset="100%" stop-color="${mixc(m.G, '#12071F', 0.55)}"/>
      </linearGradient>
    </defs>` : '';
  const paint = (key) => (m.grad ? `url(#g${key}${m.n})` : m[key]);
  const clip = m.round ? `clip-path="url(#round${m.n})"` : '';
  const roundDef = m.round ? `<clipPath id="round${m.n}"><rect x="${O}" y="${O}" width="${S}" height="${S}" rx="${m.round}"/></clipPath>` : '';
  const bars = m.bars
    ? m.bars.map((b) => `<rect x="${b.x}" y="${b.y}" width="${b.w}" height="${b.h}" fill="${m.bar}"/>`).join('\n  ')
    : `<rect x="${O + S * 0.5}" y="${m.barY}" width="${S * 0.5}" height="${m.barH}" fill="${m.bar}"/>`;
  const bevel = m.bevel ? `
    <rect x="${O}" y="${rows[1]}" width="${S}" height="3" fill="#000000" opacity="0.28"/>
    <rect x="${O}" y="${rows[3]}" width="${S}" height="3" fill="#000000" opacity="0.28"/>
    <rect x="${rows[1]}" y="${O}" width="3" height="${S}" fill="#000000" opacity="0.28"/>` : '';

  return `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512" viewBox="0 0 512 512">
  <title>m${m.n} ${m.name} — LCG mosaic</title>
  ${grad}${roundDef}
  <g ${clip}>
    <!-- G (back): fills the square — interior + right band -->
    <rect x="${O}" y="${O}" width="${S}" height="${S}" fill="${paint('G')}"/>
    <!-- C (middle): top band + left band -->
    <rect x="${O}" y="${O}" width="${S}" height="${B}" fill="${paint('C')}"/>
    <rect x="${O}" y="${O}" width="${lw}" height="${S}" fill="${paint('C')}"/>
    <!-- L (front): left band over C + bottom band -->
    <rect x="${O}" y="${O}" width="${lw}" height="${S}" fill="${paint('L')}"/>
    <rect x="${O}" y="${rows[3]}" width="${S}" height="${B}" fill="${paint('L')}"/>
    <!-- G crossbar accent stripe -->
    ${bars}
    ${bevel}
  </g>
</svg>\n`;
}

mkdirSync(OUT, { recursive: true });
for (const m of MOSAICS) writeFileSync(`${OUT}m${m.n}-${m.name}.svg`, mosaicInner(m));

const cells = MOSAICS.map((m) => `
  <svg x="${((m.n - 1) % 4) * 320 + 4}" y="${Math.floor((m.n - 1) / 4) * 336 + 34}"
       width="300" height="300" viewBox="0 0 512 512">${mosaicInner(m)}</svg>
  <text x="${((m.n - 1) % 4) * 320 + 154}" y="${Math.floor((m.n - 1) / 4) * 336 + 322}"
        text-anchor="middle" fill="#8b949e" font-family="monospace" font-size="17">m${m.n} ${m.name}</text>`).join('\n');

writeFileSync(`${OUT}mosaic-variants.svg`, `<svg xmlns="http://www.w3.org/2000/svg" width="1288" height="1012" viewBox="0 0 1288 1012">
<rect width="1288" height="1012" fill="#1c2430"/>
<text x="16" y="26" fill="#8b949e" font-family="monospace" font-size="16">mosaic bands — letters tile the square, zero gaps — pick a number, tune in mosaic-gen.mjs</text>
${cells}
</svg>\n`);

console.log(`wrote ${OUT}mosaic-variants.svg + ${MOSAICS.length} mosaic variants → brand/monogram/`);