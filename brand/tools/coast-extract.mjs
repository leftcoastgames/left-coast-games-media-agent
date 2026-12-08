#!/usr/bin/env node
// coast-extract.mjs — California coastline: Natural Earth 10m (public domain)
// → chained → simplified (Douglas–Peucker, 3 tolerances) → SVG paths.
//
// Usage:  node brand/tools/coast-extract.mjs [data.geojson]
// Data:   curl -L -o /tmp/ne_10m_coastline.geojson \
//           https://raw.githubusercontent.com/nvkelso/natural-earth-vector/master/geojson/ne_10m_coastline.geojson
//
// Output: brand/coast/coast-paths.txt    (three d-strings + metadata)
//         brand/coast/coast-preview.svg  (all three overlaid, dark bg)

import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';

const DATA = process.argv[2] || '/tmp/ne_10m_coastline.geojson';
const OUT = new URL('../coast/', import.meta.url).pathname;

// California window: Cape Mendocino → San Diego, plus a margin
const BBOX = { lonMin: -125.0, lonMax: -113.5, latMin: 32.0, latMax: 42.3 };

const geo = JSON.parse(readFileSync(DATA, 'utf8'));
const segs = []; // [[ [lon,lat], [lon,lat] ], ...]
for (const f of geo.features) {
  const g = f.geometry;
  if (!g) continue;
  const lines = g.type === 'MultiLineString' ? g.coordinates
    : g.type === 'LineString' ? [g.coordinates] : [];
  for (const line of lines) {
    for (let i = 0; i + 1 < line.length; i++) {
      const a = line[i], b = line[i + 1];
      const inA = a[0] >= BBOX.lonMin && a[0] <= BBOX.lonMax && a[1] >= BBOX.latMin && a[1] <= BBOX.latMax;
      const inB = b[0] >= BBOX.lonMin && b[0] <= BBOX.lonMax && b[1] >= BBOX.latMin && b[1] <= BBOX.latMax;
      if (inA || inB) segs.push([a, b]);
    }
  }
}
console.log(`segments in window: ${segs.length}`);

// chain segments end-to-end (key on rounded endpoints)
const key = (p) => p[0].toFixed(4) + ',' + p[1].toFixed(4);
const adj = new Map();
segs.forEach(([a, b], i) => {
  (adj.get(key(a)) || adj.set(key(a), []).get(key(a))).push(i);
  (adj.get(key(b)) || adj.set(key(b), []).get(key(b))).push(i);
});
const used = new Array(segs.length).fill(false);
const chains = [];
for (let i = 0; i < segs.length; i++) {
  if (used[i]) continue;
  used[i] = true;
  let chain = [segs[i][0], segs[i][1]];
  // extend forward then backward
  for (const dir of [1, 0]) {
    for (;;) {
      const endKey = key(dir ? chain[chain.length - 1] : chain[0]);
      const next = (adj.get(endKey) || []).find((j) => !used[j]);
      if (next === undefined) break;
      used[next] = true;
      const [a, b] = segs[next];
      const nxt = key(a) === endKey ? b : a;
      if (dir) chain.push(nxt); else chain.unshift(nxt);
    }
  }
  chains.push(chain);
}
chains.sort((a, b) => b.length - a.length);
console.log(`chains: ${chains.map((c) => c.length + ' pts').join(', ')}`);
const coast = chains[0]; // longest = mainland Pacific coast

// Douglas–Peucker
function dp(pts, tol) {
  if (pts.length <= 2) return pts.slice();
  const keep = new Array(pts.length).fill(false);
  keep[0] = keep[pts.length - 1] = true;
  const stack = [[0, pts.length - 1]];
  while (stack.length) {
    const [a, b] = stack.pop();
    if (b <= a + 1) continue;
    const A = pts[a], B = pts[b];
    const dx = B[0] - A[0], dy = B[1] - A[1], len2 = dx * dx + dy * dy;
    let maxD = -1, idx = -1;
    for (let i = a + 1; i < b; i++) {
      const P = pts[i];
      let d;
      if (len2 === 0) {
        d = Math.hypot(P[0] - A[0], P[1] - A[1]);
      } else {
        const t = Math.max(0, Math.min(1, ((P[0] - A[0]) * dx + (P[1] - A[1]) * dy) / len2));
        d = Math.hypot(P[0] - (A[0] + t * dx), P[1] - (A[1] + t * dy));
      }
      if (d > maxD) { maxD = d; idx = i; }
    }
    if (maxD > tol) { keep[idx] = true; stack.push([a, idx], [idx, b]); }
  }
  return pts.filter((_, i) => keep[i]);
}

// project to SVG space: width 900, y flipped (north up), 1px ≈ pad margin
const lons = coast.map((p) => p[0]), lats = coast.map((p) => p[1]);
const lonMin = Math.min(...lons), lonMax = Math.max(...lons);
const latMin = Math.min(...lats), latMax = Math.max(...lats);
const W = 900, PAD = 20;
const kx = Math.cos(((latMin + latMax) / 2) * Math.PI / 180);
const spanX = (lonMax - lonMin) * kx, spanY = latMax - latMin;
const scale = (W - 2 * PAD) / spanX;
const H = Math.round(spanY * scale + 2 * PAD);
const project = (p) => [
  +(PAD + (p[0] - lonMin) * kx * scale).toFixed(1),
  +(PAD + (latMax - p[1]) * scale).toFixed(1),
];
const proj = coast.map(project);
const toPath = (pts) => 'M ' + pts.map((p) => p.join(' ')).join(' L ');

const levels = [
  ['fine (0.01°)', dp(proj, 0.01 * scale)],
  ['medium (0.03°)', dp(proj, 0.03 * scale)],
  ['loose (0.08°)', dp(proj, 0.08 * scale)],
];

mkdirSync(OUT, { recursive: true });
let txt = `// California Pacific coastline — Natural Earth 10m (public domain)\n`;
txt += `// window: lon ${lonMin.toFixed(2)}..${lonMax.toFixed(2)}, lat ${latMin.toFixed(2)}..${latMax.toFixed(2)}\n`;
txt += `// projected: ${W}x${H}, north up, y flipped\n`;
for (const [name, pts] of levels) {
  txt += `\n// ${name}: ${pts.length} points\n`;
  txt += `M ${toPath(pts).slice(2)}\n`;
}
writeFileSync(OUT + 'coast-paths.txt', txt);

const colors = ['#ff8800', '#00ffcc', '#ff4fa3'];
let svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}">\n<rect width="${W}" height="${H}" fill="#0f0e17"/>\n`;
levels.forEach(([name, pts], i) => {
  svg += `<path d="${toPath(pts)}" fill="none" stroke="${colors[i]}" stroke-width="${3 - i}" opacity="0.9"/>\n`;
});
svg += `<text x="${PAD}" y="${H - 8}" fill="#8b949e" font-family="monospace" font-size="14">orange=fine cyan=medium pink=loose — pick one, then smooth in Inkscape</text>\n</svg>\n`;
writeFileSync(OUT + 'coast-preview.svg', svg);
console.log(`wrote ${OUT}coast-paths.txt + coast-preview.svg (canvas ${W}x${H})`);
levels.forEach(([name, pts]) => console.log(`  ${name}: ${pts.length} pts`));
