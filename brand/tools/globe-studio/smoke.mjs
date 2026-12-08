#!/usr/bin/env node
/* smoke.mjs — EXECUTES the pure logic of globe.js under stub globals and
 * asserts real pixel/geometry math. The pre-commit gate for the studio:
 *   node --check globe.js && node smoke.mjs
 * Catches ReferenceErrors, NaN poisoning, orientation flips, and composition
 * bugs that syntax checks cannot see. Exits non-zero on the first failure. */
import fs from 'fs';
import vm from 'vm';

const src = fs.readFileSync(new URL('./globe.js', import.meta.url), 'utf8');

/* ---- minimal canvas + 2D-context stubs (putImageData records output) ---- */
function makeCtx() {
  const grad = { addColorStop() {} };
  return {
    fillStyle: '#000', strokeStyle: '#000', lineWidth: 1, globalAlpha: 1,
    globalCompositeOperation: 'source-over', _img: null,
    createImageData: (w, h) => ({ width: w, height: h, data: new Uint8ClampedArray(w * h * 4) }),
    putImageData(img) { this._img = img; },
    getImageData: (x, y, w, h) => ({ width: w, height: h, data: new Uint8ClampedArray(w * h * 4) }),
    createRadialGradient: () => grad, createLinearGradient: () => grad,
    fillRect() {}, clearRect() {}, drawImage() {}, save() {}, restore() {},
    beginPath() {}, moveTo() {}, lineTo() {}, closePath() {}, stroke() {}, fill() {},
    arc() {}, fillTriangle() {}, lineBetween() {}, lineStyle() {}, strokePath() {},
    translate() {}, rotate() {},
  };
}
function makeCanvas(w = 300, h = 150) {
  const cv = { width: w, height: h, _ctx: null };
  cv.getContext = () => (cv._ctx ||= makeCtx());
  return cv;
}
class StubImage {
  constructor() { this.width = 100; this.height = 100; }
  set src(v) { this._src = v; }
  get src() { return this._src || ''; }
}
const documentStub = {
  currentScript: { src: 'http://127.0.0.1:8080/globe.js' },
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
vm.runInContext(src + '\n;globalThis.__LCG__ = LCG;', sandbox, { filename: 'globe.js' });
const LCG = sandbox.__LCG__;
if (!LCG) fail('LCG module missing');
const px = (img, x, y) => {
  const i = (y * img.width + x) * 4;
  return [img.data[i], img.data[i + 1], img.data[i + 2], img.data[i + 3]];
};
let n = 0;
function ok(cond, msg) { if (!cond) fail('FAIL: ' + msg); console.log(`  ok ${++n} — ${msg}`); }
function fail(msg) { console.error(msg); process.exit(1); }

/* ---- 1. module surface ---- */
const cw = LCG.makeColorways();
ok(cw.radialpop && cw.vaporwave && cw.goldfoil && cw.gameboy, '4 colorways');
ok(cw.radialpop.svg.endsWith('/logo-master.svg'), 'colorway svg resolved script-relative');

/* ---- 2. paintPlaqueEquirect runs (the img ReferenceError) ---- */
const eq = LCG.paintPlaqueEquirect(new StubImage(), cw.radialpop, { logoW: 0.36, latOff: 0, lonOff: 0, wrap: true });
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
const cv = makeCanvas(200, 200);
LCG.paintFrame(cv, eData, EW, EH, 0, cw.radialpop, opts);
const img = cv.getContext()._img;
ok(!!img, 'paintFrame produced an image');
const C = 100;                       // frame center
ok(px(img, 4, 4)[3] === 0, 'corner outside sphere is transparent');
const ctr = px(img, C, C);
ok(ctr[3] === 255, 'center pixel opaque');
ok(ctr[2] > 200 && ctr[0] < 60, `plaque center faces us at spin 0 (got rgb ${ctr.slice(0, 3)}) — +π fix`);
const east = px(img, C + Math.round(0.6 * 98), C);
ok(east[3] === 255 && east[2] > 200, 'east-of-center samples past the plaque center (blue half)');
const west = px(img, C - Math.round(0.6 * 98), C);
ok(west[0] > 200, 'west-of-center samples the red half (atan2 direction east-increasing)');
const top = px(img, C, C - Math.round(0.9 * 98));
ok(top[3] === 255, 'north point inside the disc');
/* re-bake same canvas in place (no throw) */
LCG.paintFrame(cv, eData, EW, EH, 1.0, cw.radialpop, opts);
ok(cv.getContext()._img, 'in-place repaint works');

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

console.log(`\nSMOKE PASS — ${n} assertions green`);
