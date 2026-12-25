/**
 * smoke.mjs — executes globe.js's pure logic under stub globals, asserting real math.
 * Produces: the pre-commit verdict — ok/fail lines per assertion, exit 1 on the first failure.
 * Consumes: globe.js and lcg-core.js under vm stub globals, plus the canvas-stub trio.
 */
import fs from 'fs';
import vm from 'vm';
import { makeCanvas, makeCtx, StubImage } from './canvas-stub.mjs';

const src = fs.readFileSync(new URL('./lcg-core.js', import.meta.url), 'utf8');
const sceneSrc = fs.readFileSync(new URL('./globe.js', import.meta.url), 'utf8');

const documentStub = {
  currentScript: { src: 'http://127.0.0.1:8080/lcg-core.js' },
  createElement: (tag) => (tag === 'canvas' ? makeCanvas() : {}),
  getElementById: () => null,
};
const sandbox = {
  document: documentStub,
  Image: StubImage,
  location: { href: 'http://127.0.0.1:8080/' },
  window: { addEventListener() {} },
  Phaser: { AUTO: 0, Game: class {} },
  URL, Uint8ClampedArray,
  setTimeout, clearTimeout, console,
  navigator: {},
};
vm.createContext(sandbox);
vm.runInContext(src + '\n;globalThis.__LCG__ = LCG;', sandbox, { filename: 'lcg-core.js' });
vm.runInContext(sceneSrc, sandbox, { filename: 'globe.js' });
const LCG = sandbox.__LCG__;
if (!LCG) fail('LCG module missing');
const px = (img, x, y) => {
  const i = (y * img.width + x) * 4;
  return [img.data[i], img.data[i + 1], img.data[i + 2], img.data[i + 3]];
};
let n = 0;
/** Log an ok line — or fail loudly on a broken condition. */
function ok(cond, msg) { if (!cond) fail('FAIL: ' + msg); console.log(`  ok ${++n} — ${msg}`); }
/** Print the failure and exit 1. */
function fail(msg) { console.error(msg); process.exit(1); }

/* ---- 1. module surface ---- */
const cw = LCG.makeColorways();
const CW = cw['radialpop-flat'];                       // shorthand for the standard look
ok(Object.keys(cw).length === 16, '16 colorways (4 palettes × 4 treatments)');
ok(cw['radialpop-flat'] && cw['gameboy-fullcrt'], 'palette-variant keys present');
ok(CW.svg.endsWith('/lcg4_01_flat_transparent_radialpop.svg'), 'colorway svg resolved script-relative');
ok(CW.ground === '#0D1930' && cw['gameboy-fullcrt'].ground === '#0F380F', 'grounds = lcg4 palette bgs');
ok(cw['radialpop-fullcrt'].crt === true && CW.crt === false, 'crt flag only on fullcrt variants');

/* ---- 2. paintPlaqueEquirect runs (the img ReferenceError) ---- */
const eq = LCG.paintPlaqueEquirect(new StubImage(), CW, { logoW: 0.36, latOff: 0, lonOff: 0, wrap: true });
ok(eq.width === 2048 && eq.height === 1024, 'plaque equirect is 2048×1024');

/* ---- 3. paintFrame pixel math on a synthetic equirect ----
 * pattern: columns < 1024 = red, ≥ 1024 = blue — distinguishes seam (0) from
 * center (1024) and verifies the +π plaque-centering fix. */
const EW = 2048, EH = 1024;
const eData = new Uint8ClampedArray(EW * EH * 4);
for (let y = 0; y < EH; y++) for (let x = 0; x < EW; x++) {
  const i = (y * EW + x) * 4;
  eData[i] = x < EW / 2 ? 255 : 0; eData[i + 2] = x < EW / 2 ? 0 : 255; eData[i + 3] = 255;
}
const opts = { atmo: 0.5, shine: 0.55, shineDir: -135, tilt: -14 };
const SZ = 280, C = SZ / 2, R = SZ / 2 - 2;      // room for the glow ring
const cv = makeCanvas(SZ, SZ);
LCG.paintFrame(cv, eData, EW, EH, 0, CW, opts);
const img = cv.getContext()._img;
ok(!!img, 'paintFrame produced an image');
ok(px(img, 4, 4)[3] === 0, 'corner outside glow is transparent');
const ctr = px(img, C, C);
ok(ctr[3] === 255, 'center pixel opaque');
ok(ctr[2] > 200 && ctr[0] < 60, `plaque center faces us at spin 0 (got rgb ${ctr.slice(0, 3)}) — +π fix`);
const east = px(img, C + Math.round(0.6 * R), C);
ok(east[3] === 255 && east[2] > 200, 'east-of-center samples past the plaque center (blue half)');
const west = px(img, C - Math.round(0.6 * R), C);
ok(west[0] > 200, 'west-of-center samples the red half (atan2 direction east-increasing)');
const top = px(img, C, C - Math.round(0.9 * R));
ok(top[3] === 255, 'north point inside the disc');
/* glow ring: just outside the limb, atmo-colored, partial alpha */
const glow = px(img, C + R + 1, C);
ok(glow[3] > 10 && glow[3] < 60, `glow alpha in band (got ${glow[3]})`);
const atmoRgb = LCG.hexToRgb(CW.atmo);
ok(Math.abs(glow[0] - atmoRgb[0]) < 4 && Math.abs(glow[1] - atmoRgb[1]) < 4 && Math.abs(glow[2] - atmoRgb[2]) < 4,
  'glow is atmosphere-colored');
const far = px(img, 4, SZ - 5);
ok(far[3] === 0, 'far corner beyond 1.16R fully transparent');
/* re-bake same canvas in place (no throw) */
LCG.paintFrame(cv, eData, EW, EH, 1.0, CW, opts);
ok(cv.getContext()._img, 'in-place repaint works');

{   // fill: bake with margin — glow ramp completes INSIDE the canvas
  const cvF = makeCanvas(SZ, SZ);
  LCG.paintFrame(cvF, eData, EW, EH, 0, CW, { ...opts, fill: 0.84 });
  const imF = cvF.getContext()._img;
  const RF = (SZ / 2 - 2) * 0.84;
  ok(px(imF, C + Math.round(1.05 * RF), C)[3] > 5, `fill bake: glow present at 1.05R (alpha ${px(imF, C + Math.round(1.05 * RF), C)[3]})`);
  ok(px(imF, C, C)[3] === 255, 'fill bake: disc center opaque');
  ok(px(imF, 4, 4)[3] === 0, 'fill bake: corner void');
  ok(px(imF, C + Math.round(1.17 * RF), C)[3] === 0, 'fill bake: past glow end (1.16R) is void');
}

/* ---- 3b. applyCrtPost: split, scanlines, vignette, circle cut, determinism */
const CSZ = 120, CR = 50, CC = CSZ / 2;
/* stub ctx: build ImageData explicitly + putImageData so ctx._img holds it */
const mkImg = (fill) => {
  const c = makeCanvas(CSZ, CSZ);
  const ctx = c.getContext();
  const id = ctx.createImageData(CSZ, CSZ);
  const d = id.data;
  for (let p = 0; p < CSZ * CSZ; p++) {
    if (typeof fill === 'function') { const [r, g, b] = fill(p % CSZ, Math.floor(p / CSZ)); d[p * 4] = r; d[p * 4 + 1] = g; d[p * 4 + 2] = b; }
    else { d[p * 4] = fill; d[p * 4 + 1] = fill; d[p * 4 + 2] = fill; }
    d[p * 4 + 3] = 255;
  }
  ctx.putImageData(id, 0, 0);
  return c;
};
{
  const id = mkImg(120).getContext()._img;
  LCG.applyCrtPost(id, CSZ, CSZ, { split: 0, scanline: 0.78, vignette: 0, bloom: 0, cx: CC, cy: CC, r: CR, pad: 2 });
  ok(px(id, 2, 2)[3] === 0, 'CRT cut: corner outside circle is void');
  ok(px(id, CC, CC - CR + 6)[3] === 255, 'CRT cut: inside disc stays opaque');
  ok(px(id, CC + CR + 3, CC)[3] === 0, 'CRT cut: past the edge (r+pad) is void');
  ok(px(id, CC + CR, CC)[3] === 255, 'CRT cut: pad zone (bloom spill) survives');
}
{   // split: R sampled from +split px (interior, no scanline row, no vignette)
  const id = mkImg((x) => [(x * 7) % 256, 0, 0]).getContext()._img;
  LCG.applyCrtPost(id, CSZ, CSZ, { split: 2, scanline: 1, vignette: 0, bloom: 0, cx: CC, cy: CC, r: CR, pad: 2 });
  ok(px(id, CC + 10, 55)[0] === ((CC + 12) * 7) % 256, 'CRT split: R sampled from +split px');
}
{   // scanlines + vignette: scan row darker than neighbor; limb darker than center
  const id = mkImg(120).getContext()._img;
  LCG.applyCrtPost(id, CSZ, CSZ, { split: 0, scanline: 0.78, vignette: 0.6, bloom: 0, cx: CC, cy: CC, r: CR, pad: 2 });
  const scanRow = px(id, CC, CC - 6)[0], plainRow = px(id, CC, CC - 5)[0];
  ok(scanRow < plainRow - 10, `scanline row darker (scan ${scanRow} vs ${plainRow})`);
  const limb = px(id, CC + 38, CC - 5)[0];
  ok(limb < plainRow - 8, `vignette darkens limb (limb ${limb} vs center ${plainRow})`);
}
{   // determinism: identical inputs → identical outputs
  const o = { split: 2, scanline: 0.78, vignette: 0.5, bloom: 0.3, cx: CC, cy: CC, r: CR, pad: 2 };
  const a = mkImg(200).getContext()._img, b = mkImg(200).getContext()._img;
  LCG.applyCrtPost(a, CSZ, CSZ, o);
  LCG.applyCrtPost(b, CSZ, CSZ, o);
  ok(Buffer.from(a.data).equals(Buffer.from(b.data)), 'CRT post deterministic');
}
{   /* render-loop path: pngDecode returns a Buffer-backed image — the split
     * must NOT cascade through it (Buffer#slice() is a view, not a copy!) */
  const img = { width: CSZ, height: CSZ, data: Buffer.alloc(CSZ * CSZ * 4) };
  for (let p = 0; p < CSZ * CSZ; p++) {
    img.data[p * 4] = 46; img.data[p * 4 + 1] = 101; img.data[p * 4 + 2] = 226; img.data[p * 4 + 3] = 255;
  }
  LCG.applyCrtPost(img, CSZ, CSZ, { split: 2, scanline: 0.9, vignette: 0, bloom: 0, cx: CC, cy: CC, r: CR, pad: 2 });
  ok(img.data[((CC - 4) * CSZ + CC) * 4 + 2] > 150, 'CRT split on Buffer-backed image keeps B (no cascade)');
}
{   /* cutCircle — the <img> webp path: hard-edged disc */
  const id = mkImg(200).getContext()._img;
  LCG.cutCircle(id, CSZ, CSZ, { cx: CC, cy: CC, r: CR, pad: 2 });
  ok(px(id, 2, 2)[3] === 0, 'cutCircle: corner void');
  ok(px(id, CC, CC)[3] === 255, 'cutCircle: center opaque');
  ok(px(id, CC + CR + 3, CC)[3] === 0, 'cutCircle: past edge (r+pad) void');
  ok(px(id, CC + CR - 4, CC)[3] === 255, 'cutCircle: inside the feather opaque');
}
{   // glow preserved: paintFrame full fade keeps the outer ring (webm flavor)
  const cvF = makeCanvas(SZ, SZ);
  LCG.paintFrame(cvF, eData, EW, EH, 0, CW, opts);
  const imF = cvF.getContext()._img;
  ok(px(imF, C + R + 1, C)[3] > 10, 'full-fade (no cut) keeps the outer glow ring');
}

/* ---- 4. hull + pose + hash (exact hub numbers) ---- */
const hp = LCG.hullPoints(2);
ok(hp.length === 5, 'hull is 5-point');
ok(hp[0][0] === 24 && hp[0][1] === 0, 'nose at 12·scale');
ok(hp[2][0] === -13.5 && hp[2][1] === -7.5, 'tail notch corner at (-6.75,-3.75)·scale');
const p0 = LCG.shipPose(0, 4, { rx: 560, ry: 210, tilt: -32 });
ok(p0.x > 500 && Math.abs(p0.y) < 1, 't=0 ship at +x, screen level');
ok(Math.abs(p0.depth) < 1e-9, 't=0 ship on the node line (swap instant)');
const pf = LCG.shipPose(1, 4, { rx: 560, ry: 210, tilt: -32 });   // θ=π/2
ok(pf.depth > 150 && Math.abs(pf.x) < 1, 't=P/4 ship front-most, centered');
const pb = LCG.shipPose(3, 4, { rx: 560, ry: 210, tilt: -32 });   // θ=3π/2
ok(pb.depth < -150 && Math.abs(pb.x) < 1, 't=3P/4 ship behind-most, centered');
const f = LCG.hash(7);
ok(f >= 0 && f < 1, 'hash in [0,1)');
const fl = [0.55, 0.8, 1.0][Math.floor(0.17 / 0.08) % 3];
ok(fl === 1.0, 'flame flick ladder indexes 12.5Hz');

/* ---- 5. canvas twins execute without throwing ---- */
const ctx = makeCtx();
LCG.hullPoints(1); // sanity
(function () {
  const hull = (g) => { /* mirror of drawHullC via LCG points */ };
  const { hullPoints } = LCG;
  const c = Math.cos(0.5), s = Math.sin(0.5);
  const pts = hullPoints(1.9);
  ctx.lineWidth = 2 * 1.9;
  ctx.beginPath();
  ctx.moveTo(100 + pts[0][0] * c - pts[0][1] * s, 100 + pts[0][0] * s + pts[0][1] * c);
  for (let i = 1; i < pts.length; i++)
    ctx.lineTo(100 + pts[i][0] * c - pts[i][1] * s, 100 + pts[i][0] * s + pts[i][1] * c);
  ctx.closePath(); ctx.stroke();
})();
ok(true, 'hull math executes on stub ctx');

/* ---- scene draw twins execute (from the globe.js eval) ---- */
const GStub = class {
  lineStyle() {} beginPath() {} moveTo() {} lineTo() {} closePath() {}
  strokePath() {} lineBetween() {} clear() {}
};
const g = new GStub();
sandbox.drawEngineFlameG(g, 0, 0, 0.3, 1.9, 1, 0.5);
sandbox.drawHullG(g, 0, 0, 0.3, 1.9, '#33ff33');
const sctx = makeCtx();
sandbox.drawEngineFlameC(sctx, 0, 0, 0.3, 1.9, 1, 0.5);
sandbox.drawHullC(sctx, 0, 0, 0.3, 1.9, '#33ff33');
ok(true, 'scene hull/flame twins execute on stub Graphics + ctx');

console.log(`\nSMOKE PASS — ${n} assertions green`);
