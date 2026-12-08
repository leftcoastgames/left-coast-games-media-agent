/* globe.js — LCG monogram planet + tidally-locked chevron orbit.
 *
 * Architecture (reusable per the SPACE_VECTOR contract):
 *   LCG.makeColorways()      → palette table (swap for your own)
 *   LCG.paintEquirect(w,h,spec) → spec → 2:1 canvas texture (logo bands → lon/lat)
 *   LCG.bakeSphere(...)      → per-rotation-frame ImageData (orthographic ray-cast)
 *   LCG.shipPoints(scale)    → chevron geometry (port of hub/render.ts drawShip)
 *   LCG.shipPose(t, orbit)   → position + rotation + z on the tilted ellipse
 * The Phaser scene below is a thin consumer; SPACE_VECTOR imports the LCG
 * module and drives it with its own palette/ship in real time.
 */
'use strict';
const LCG = (() => {

  /* ---------- colorways (fill spec for the three bands) ---------- */
  // ground = back shape, mid = middle, front = front (z-order from the master)
  function makeColorways() {
    return {
      radialpop: {
        ground: { type: 'radial', c: ['#FF6C11', '#F72585'], hint: 'orange→magenta' },
        mid:    { type: 'radial', c: ['#2DE1FC', '#1B4FA0'] },
        front:  { type: 'radial', c: ['#FFD76E', '#FF6C11'] },
        atmo:   '#2DE1FC',
      },
      vaporwave: {
        ground: { type: 'flat', c: ['#3a2a5e'] },
        mid:    { type: 'flat', c: ['#F72585'] },
        front:  { type: 'flat', c: ['#2DE1FC'] },
        atmo:   '#F72585',
      },
      goldfoil: {
        ground: { type: 'flat', c: ['#5a1220'] },
        mid:    { type: 'linear', c: ['#8a6a2f', '#f0d48a', '#7a4a18'] },
        front:  { type: 'linear', c: ['#f6e2a0', '#b8860b'] },
        atmo:   '#FFD76E',
      },
      gameboy: {
        ground: { type: 'flat', c: ['#0f380f'] },
        mid:    { type: 'flat', c: ['#306230'] },
        front:  { type: 'flat', c: ['#8bac0f'] },
        atmo:   '#9bbc0f',
      },
    };
  }

  /* ---------- logo → equirectangular band spec ----------
   * The monogram, unwrapped onto lon/lat:
   *   back (ground):  full wrap          → lon [-π, π], lat band [-1, 1]
   *   middle (C):     top band           → wraps over the north cap
   *   front (L):      left column + bottom → meridian band + south cap band
   * Bands are rounded-rect regions in (lon, lat) space; the sphere baker
   * projects them, so continents wrap correctly and foreshorten at limbs.
   */
  function bandSpec() {
    return {
      ground: { lon: [-Math.PI, Math.PI], lat: [-1.0, 1.0], round: 0.5 },
      mid:    { lon: [-Math.PI, Math.PI], lat: [0.15, 1.0], round: 0.5 },   // C top
      frontLon: { lon: [-Math.PI, -0.25], lat: [-1.0, 1.0], round: 0.45 },  // L column
      frontLat: { lon: [-Math.PI, Math.PI], lat: [-1.0, -0.2], round: 0.45 }, // L bottom
      front: {}, // front uses the two regions above
    };
  }

  /* ---------- paint the 2:1 equirect texture ---------- */
  function shadeAt(specBand, u, v) { // u,v in [0,1] across the band
    // radial-ish shading: lighter toward one corner, darker opposite
    const t = Math.max(0, Math.min(1, 0.25 + 0.6 * (u * 0.4 + (1 - v) * 0.6)));
    return t;
  }
  function hexToRgb(hex) {
    const n = parseInt(hex.slice(1), 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  }
  function lerpColor(a, b, t) {
    return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
  }
  function bandColor(fillspec, u, v) {
    const t = shadeAt(fillspec, u, v);
    if (fillspec.type === 'flat') return hexToRgb(fillspec.c[0]);
    if (fillspec.type === 'radial') return lerpColor(hexToRgb(fillspec.c[0]), hexToRgb(fillspec.c[1]), t);
    if (fillspec.type === 'linear') {
      const stops = fillspec.c.map(hexToRgb);
      const x = t * (stops.length - 1);
      const i = Math.min(stops.length - 2, Math.floor(x));
      return lerpColor(stops[i], stops[i + 1], x - i);
    }
    return [255, 0, 255];
  }

  /* paintEquirect(w, h, colorway) → HTMLCanvasElement (2:1)
   * Layout mirrors the master's z-order: ground, then mid band, then front
   * (front column + front bottom painted last so they win where they overlap).
   */
  function paintEquirect(w, h, cw) {
    const cv = document.createElement('canvas');
    cv.width = w; cv.height = h;
    const ctx = cv.getContext('2d');
    const img = ctx.createImageData(w, h);
    const d = img.data;
    const spec = bandSpec();
    const inBand = (lon, lat, b) =>
      lon >= b.lon[0] && lon <= b.lon[1] && lat >= b.lat[0] && lat <= b.lat[1];
    for (let y = 0; y < h; y++) {
      const v = y / (h - 1);
      const lat = 1 - 2 * v;             // +1 north … -1 south
      for (let x = 0; x < w; x++) {
        const u = x / (w - 1);
        const lon = -Math.PI + 2 * Math.PI * u;
        let rgb;
        if (inBand(lon, lat, spec.frontLon) || inBand(lon, lat, spec.frontLat)) {
          rgb = bandColor(cw.front, u, v);          // front (L) — top z
        } else if (inBand(lon, lat, spec.mid)) {
          rgb = bandColor(cw.mid, u, v);            // middle (C)
        } else {
          rgb = bandColor(cw.ground, u, v);         // ground (G/back)
        }
        const i = (y * w + x) * 4;
        d[i] = rgb[0]; d[i + 1] = rgb[1]; d[i + 2] = rgb[2]; d[i + 3] = 255;
      }
    }
    ctx.putImageData(img, 0, 0);
    return cv;
  }

  /* ---------- sphere baker ----------
   * Bake N rotation frames as ImageData: for each output pixel, cast a ray
   * at the sphere, get (lat, lon), sample the equirect at lon + spinOffset.
   * Adds limb darkening + atmosphere rim + planetshine, all colorway-aware.
   */
  function bakeSphere(size, equirect, cw, opts = {}) {
    const frames = opts.frames || 32;
    const atmo = opts.atmo !== undefined ? opts.atmo : 0.5;
    const shine = opts.shine !== undefined ? opts.shine : 0.55;
    const shineDir = (opts.shineDir !== undefined ? opts.shineDir : -135) * Math.PI / 180;
    const tilt = (opts.tilt !== undefined ? opts.tilt : -14) * Math.PI / 180;
    const out = [];
    const ew = equirect.width, eh = equirect.height;
    const ectx = equirect.getContext('2d');
    const eData = ectx.getImageData(0, 0, ew, eh).data;
    const atmoRgb = hexToRgb(cw.atmo);
    const R = size / 2 - 2;
    const cx = size / 2, cy = size / 2;
    const cosT = Math.cos(tilt), sinT = Math.sin(tilt);
    // shine direction on the disc (screen space), tilted with the axis
    const sx = Math.cos(shineDir), sy = Math.sin(shineDir);
    const shx = sx * cosT - sy * sinT, shy = sx * sinT + sy * cosT;

    for (let f = 0; f < frames; f++) {
      const spin = opts.spin !== undefined ? opts.spin : (f / frames) * Math.PI * 2;
      const cv = document.createElement('canvas');
      cv.width = size; cv.height = size;
      const ctx = cv.getContext('2d');
      const img = ctx.createImageData(size, size);
      const d = img.data;
      for (let py = 0; py < size; py++) {
        // screen → (tilt-rotated) disc coords
        const dy0 = (py - cy) / R;
        for (let px = 0; px < size; px++) {
          const dx0 = (px - cx) / R;
          const dx = dx0 * cosT + dy0 * sinT;   // un-tilt
          const dy = -dx0 * sinT + dy0 * cosT;
          const r2 = dx * dx + dy * dy;
          const i = (py * size + px) * 4;
          if (r2 > 1.0) { d[i + 3] = 0; continue; }        // outside sphere → transparent
          const z = Math.sqrt(Math.max(0, 1 - r2));        // ray-sphere hit
          // point on unit sphere (y up = north)
          const X = dx, Y = dy, Z = z;
          const lat = Math.asin(Math.max(-1, Math.min(1, Y)));           // [-π/2, π/2]
          let lon = Math.atan2(X, Z) + spin;                              // rotation
          lon = ((lon % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI);    // [0, 2π)
          // sample equirect
          const u = Math.min(ew - 1, Math.floor((lon / (2 * Math.PI)) * ew));
          const v = Math.min(eh - 1, Math.floor(((Math.PI / 2 - lat) / Math.PI) * eh));
          const j = (v * ew + u) * 4;
          let r = eData[j], g = eData[j + 1], b = eData[j + 2];
          // limb darkening: darken toward the rim
          const limb = Math.sqrt(r2);
          const dark = 1 - 0.45 * limb * limb * limb;
          r *= dark; g *= dark; b *= dark;
          // planetshine: diffuse highlight facing the shine point
          const dot = (dx * shx + dy * shy);
          const lit = Math.max(0, dot) * shine;
          r += 255 * lit * 0.25; g += 255 * lit * 0.25; b += 255 * lit * 0.25;
          // atmosphere rim: blend toward atmo color in the last 12% of the radius
          const rim = Math.max(0, (limb - 0.82) / 0.18);
          if (rim > 0) {
            const a = rim * rim * atmo;
            r = r + (atmoRgb[0] - r) * a;
            g = g + (atmoRgb[1] - g) * a;
            b = b + (atmoRgb[2] - b) * a;
          }
          d[i] = r; d[i + 1] = g; d[i + 2] = b; d[i + 3] = 255;
        }
      }
      ctx.putImageData(img, 0, 0);
      // atmosphere glow outside the sphere (separate pass, transparent bg)
      if (atmo > 0) {
        ctx.save();
        ctx.globalCompositeOperation = 'destination-over';
        const grd = ctx.createRadialGradient(cx, cy, R * 0.96, cx, cy, R * 1.16);
        grd.addColorStop(0, hexWithAlpha(cw.atmo, 0.35 * atmo));
        grd.addColorStop(0.45, hexWithAlpha(cw.atmo, 0.12 * atmo));
        grd.addColorStop(1, hexWithAlpha(cw.atmo, 0));
        ctx.fillStyle = grd;
        ctx.fillRect(0, 0, size, size);
        ctx.restore();
      }
      out.push(cv);
    }
    return out;
  }
  function hexWithAlpha(hex, a) {
    const [r, g, b] = hexToRgb(hex);
    return `rgba(${r},${g},${b},${a})`;
  }

  /* ---------- ship: exact port of hub/render.ts drawShip geometry ---------- */
  // pts = [[14,0],[-11,-8],[-7,0],[-11,8]] — chevron, stroked not filled.
  function shipPoints(scale = 1) {
    return [[14, 0], [-11, -8], [-7, 0], [-11, 8]].map(([x, y]) => [x * scale, y * scale]);
  }

  /* ---------- tidally-locked orbit pose ----------
   * Ellipse in the xz-plane, tilted about the screen x-axis by otilt.
   * Planet spins once per orbit (tidal lock): spin = 2π·t/P, orbit angle θ = 2π·t/P.
   * Returns {x, y, z, rot, depth} — depth>0 = in front of planet center plane.
   */
  function shipPose(t, P, orb) {
    const th = (2 * Math.PI * t) / P;
    // parametric ellipse before tilt: x = rx·cos, z = ry·sin
    const ex = orb.rx * Math.cos(th);
    const ez = orb.ry * Math.sin(th);
    const ot = orb.tilt * Math.PI / 180;
    // tilt about x-axis: y' = z·sin, z' = z·cos
    const x = ex;
    const y = ez * Math.sin(ot);
    const z = ez * Math.cos(ot);
    // velocity direction (tangent) in screen space for nose rotation
    const dx = -orb.rx * Math.sin(th);
    const dz = orb.ry * Math.cos(th);
    const dy = dz * Math.sin(ot);
    const rot = Math.atan2(dy, dx);
    return { x, y, z, rot, depth: z };
  }

  return { makeColorways, paintEquirect, bandSpec, bandColor, hexToRgb, lerpColor,
           bakeSphere, hexWithAlpha, shipPoints, shipPose };
})();

/* =====================================================================
 * Phaser scene — thin consumer of the LCG module above.
 * Deterministic: everything is a pure function of (params, T).
 * Playback textures bake at 800px; exports re-bake at full size on demand.
 */
const PARAMS = {
  colorway: 'radialpop',
  spinP: 4,          // seconds per revolution (= orbit period, tidal lock)
  atmo: 0.5, shine: 0.55, shineDir: -135, tilt: -14,
  shipOn: true,
  orbx: 470, orby: 160, otilt: -18,
  sscale: 1.6, scolor: '#ff8800', flare: 1,
  stars: true, speed: 1,
};
const VIEW = 1024;
const PLANET_R = 300;
const BAKE = 800;
const FRAMES = 32;

let game;
let repaintShip = null;
const state = { T: 0, paused: false, equirect: null, baking: false };

function mulberry32(a) {
  return function () {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
function makeStars(scene, key) {
  const cv = document.createElement('canvas');
  cv.width = VIEW; cv.height = VIEW;
  const ctx = cv.getContext('2d');
  const rnd = mulberry32(7151);
  for (let i = 0; i < 340; i++) {
    const x = rnd() * VIEW, y = rnd() * VIEW, m = rnd();
    const r = m > 0.94 ? 1.8 : m > 0.7 ? 1.2 : 0.7;
    ctx.fillStyle = `rgba(255,255,255,${(0.25 + rnd() * 0.75).toFixed(2)})`;
    ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill();
  }
  scene.textures.addCanvas(key, cv);
  return scene.add.image(VIEW / 2, VIEW / 2, key).setDepth(0);
}

/* chevron + flare on any 2D context (shared by texture + export) */
function drawShip(ctx, x, y, rot, scale, color, flarePct, tFlip) {
  const pts = LCG.shipPoints(scale);
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);
  if (flarePct > 0) {
    const fl = (10 + Math.sin(tFlip * 37) * 3 + Math.sin(tFlip * 23) * 2) * scale * flarePct;
    ctx.fillStyle = 'rgba(255,220,120,0.9)';
    ctx.beginPath();
    ctx.moveTo(pts[2][0], pts[2][1]);
    ctx.lineTo(pts[2][0] - fl, pts[2][1] + 3 * scale);
    ctx.lineTo(pts[2][0] - fl, pts[2][1] - 3 * scale);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = 'rgba(255,136,0,0.65)';
    ctx.beginPath();
    ctx.moveTo(pts[2][0], pts[2][1]);
    ctx.lineTo(pts[2][0] - fl * 1.7, pts[2][1] + 5.5 * scale);
    ctx.lineTo(pts[2][0] - fl * 1.7, pts[2][1] - 5.5 * scale);
    ctx.closePath(); ctx.fill();
  }
  ctx.strokeStyle = color;
  ctx.lineWidth = 2.6 * scale;
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
  ctx.closePath();
  ctx.stroke();
  ctx.restore();
}

/* ---------- scene ---------- */
function sceneCreate() {
  const S = this;
  S.stars = makeStars(S, 'stars');
  S.shipBack = S.add.image(VIEW / 2, VIEW / 2, 'ship').setDepth(1).setVisible(false);
  S.planet = S.add.image(VIEW / 2, VIEW / 2, 'globe0').setDepth(5);
  S.shipFront = S.add.image(VIEW / 2, VIEW / 2, 'ship').setDepth(10).setVisible(false);
  S.flareF = S.add.graphics().setDepth(10);
  S.flareB = S.add.graphics().setDepth(1);
  paintShipTexture(S, PARAMS.scolor);
  bakeAll(S);
}

async function bakeAll(S) {
  if (state.baking) return;
  state.baking = true;
  document.getElementById('baking').style.display = 'flex';
  await new Promise(r => setTimeout(r, 30));
  const cw = LCG.makeColorways()[PARAMS.colorway];
  state.equirect = LCG.paintEquirect(1024, 512, cw);
  for (let f = 0; f < FRAMES; f++) {
    const cv = LCG.bakeSphere(BAKE, state.equirect, cw, {
      frames: 1, spin: (f / FRAMES) * Math.PI * 2,
      atmo: PARAMS.atmo, shine: PARAMS.shine, shineDir: PARAMS.shineDir, tilt: PARAMS.tilt,
    })[0];
    const key = `globe${f}`;
    if (S.textures.exists(key)) S.textures.remove(key);
    S.textures.addCanvas(key, cv);
    if (f % 8 === 7) await new Promise(r => setTimeout(r));
  }
  S.planet.setTexture('globe0');
  document.getElementById('baking').style.display = 'none';
  state.baking = false;
}

function paintShipTexture(S, color) {
  if (S.textures.exists('ship')) S.textures.remove('ship');
  const cv = document.createElement('canvas');
  cv.width = 160; cv.height = 160;
  drawShip(cv.getContext('2d'), 80, 80, 0, PARAMS.sscale * 2.2, color, 0, 0);
  S.textures.addCanvas('ship', cv);
  S.shipBack.setTexture('ship');
  S.shipFront.setTexture('ship');
  repaintShip = c => paintShipTexture(S, c);
}

/* ---------- update: pure function of (params, T) ---------- */
function sceneUpdate(time, delta) {
  const S = this;
  if (!state.paused && !state.baking) state.T += (delta / 1000) * PARAMS.speed;
  const P = PARAMS.spinP;
  const tLoc = ((state.T % P) + P) % P;
  const fIdx = Math.floor((tLoc / P) * FRAMES) % FRAMES;
  if (!state.baking && S.textures.exists(`globe${fIdx}`)) S.planet.setTexture(`globe${fIdx}`);

  const pose = LCG.shipPose(tLoc, P, { rx: PARAMS.orbx, ry: PARAMS.orby, tilt: PARAMS.otilt });
  const sx = VIEW / 2 + pose.x, sy = VIEW / 2 + pose.y;
  const behind = pose.depth < 0;
  const insideSil = (pose.x * pose.x + pose.y * pose.y) < (PLANET_R * 0.98) ** 2;
  const occluded = behind && insideSil;
  S.shipFront.setVisible(PARAMS.shipOn && !behind);
  S.shipBack.setVisible(PARAMS.shipOn && behind && !occluded);
  S.shipFront.setPosition(sx, sy); S.shipFront.setRotation(pose.rot);
  S.shipBack.setPosition(sx, sy); S.shipBack.setRotation(pose.rot);

  // flare lives on a Graphics layer matching the ship's depth
  S.flareF.clear(); S.flareB.clear();
  if (PARAMS.shipOn && !occluded && PARAMS.flare > 0) {
    drawFlareG(behind ? S.flareB : S.flareF, sx, sy, pose.rot, PARAMS.sscale, tLoc, PARAMS.flare);
  }

  const bar = document.getElementById('tbar');
  if (document.activeElement !== bar) bar.value = Math.round((tLoc / P) * 2000);
  document.getElementById('tread').textContent = `T ${tLoc.toFixed(2)} / ${P.toFixed(2)}`;
}

function drawFlareG(g, x, y, rot, scale, t, flarePct) {
  const pts = LCG.shipPoints(scale);
  const fl = (10 + Math.sin(t * 37) * 3 + Math.sin(t * 23) * 2) * scale * flarePct;
  if (fl <= 0) return;
  const cos = Math.cos(rot), sin = Math.sin(rot);
  const tx = (px, py) => [x + px * cos - py * sin, y + px * sin + py * cos];
  const nx = pts[2][0], ny = pts[2][1];
  const [ax, ay] = tx(nx, ny);
  const [bx, by] = tx(nx - fl, ny + 3 * scale);
  const [cx2, cy2] = tx(nx - fl, ny - 3 * scale);
  g.fillStyle(0xffd878, 0.85);
  g.fillTriangle(ax, ay, bx, by, cx2, cy2);
  const [dx2, dy2] = tx(nx - fl * 1.7, ny + 5.5 * scale);
  const [ex2, ey2] = tx(nx - fl * 1.7, ny - 5.5 * scale);
  g.fillStyle(0xff8800, 0.6);
  g.fillTriangle(ax, ay, dx2, dy2, ex2, ey2);
}

/* ---------- export: re-bake the exact frame at full size, transparent ---------- */
function exportPNG() {
  if (!state.equirect) { toast('still baking — one sec'); return; }
  const size = parseInt(document.getElementById('c_exsize').value, 10);
  const P = PARAMS.spinP;
  const tLoc = ((state.T % P) + P) % P;
  const cw = LCG.makeColorways()[PARAMS.colorway];
  const baked = LCG.bakeSphere(size, state.equirect, cw, {
    frames: 1, spin: (tLoc / P) * Math.PI * 2,
    atmo: PARAMS.atmo, shine: PARAMS.shine, shineDir: PARAMS.shineDir, tilt: PARAMS.tilt,
  })[0];
  const cv = document.createElement('canvas');
  cv.width = size; cv.height = size;
  const ctx = cv.getContext('2d');
  ctx.drawImage(baked, 0, 0);
  if (PARAMS.shipOn) {
    const pose = LCG.shipPose(tLoc, P, { rx: PARAMS.orbx, ry: PARAMS.orby, tilt: PARAMS.otilt });
    const k = size / VIEW;
    const behind = pose.depth < 0;
    const insideSil = (pose.x * pose.x + pose.y * pose.y) < (PLANET_R * 0.98 * k) ** 2;
    if (!(behind && insideSil)) {
      drawShip(ctx, size / 2 + pose.x * k, size / 2 + pose.y * k, pose.rot,
               PARAMS.sscale * k, PARAMS.scolor, PARAMS.flare, tLoc);
    }
  }
  const a = document.createElement('a');
  a.download = `globe-${PARAMS.colorway}-t${tLoc.toFixed(2)}s-${size}px.png`;
  a.href = cv.toDataURL('image/png');
  a.click();
  toast(`exported ${a.download}`);
}

function toast(msg) {
  const el = document.getElementById('toast');
  el.textContent = msg; el.style.display = 'block';
  clearTimeout(toast._h);
  toast._h = setTimeout(() => { el.style.display = 'none'; }, 2200);
}

/* ---------- UI wiring ---------- */
function wireUI(S) {
  const $ = id => document.getElementById(id);
  const bind = (id, key, onChange) => {
    const el = $(id);
    const upd = () => {
      const v = el.type === 'checkbox' ? el.checked
        : el.type === 'range' ? parseFloat(el.value)
        : el.value;
      PARAMS[key] = v;
      const out = $('v_' + id.slice(2));
      if (out) out.textContent = el.type === 'range' ? v : '';
      if (onChange) onChange(v);
    };
    el.addEventListener('input', upd);
    upd();
  };
  const rebake = () => { if (!state.baking) bakeAll(S); };
  bind('c_spin', 'spinP');
  bind('c_atmo', 'atmo'); $('c_atmo').addEventListener('change', rebake);
  bind('c_shine', 'shine'); $('c_shine').addEventListener('change', rebake);
  bind('c_shinedir', 'shineDir'); $('c_shinedir').addEventListener('change', rebake);
  bind('c_tilt', 'tilt'); $('c_tilt').addEventListener('change', rebake);
  $('c_colorway').addEventListener('change', e => { PARAMS.colorway = e.target.value; rebake(); });
  bind('c_ship', 'shipOn');
  bind('c_orbx', 'orbx');
  bind('c_orby', 'orby');
  bind('c_otilt', 'otilt');
  bind('c_sscale', 'sscale', () => repaintShip && repaintShip(PARAMS.scolor));
  bind('c_scolor', 'scolor', v => repaintShip && repaintShip(v));
  bind('c_flare', 'flare');
  bind('c_stars', 'stars', v => S.stars.setVisible(v));
  bind('c_speed', 'speed');

  $('b_pause').addEventListener('click', () => {
    state.paused = !state.paused;
    $('b_pause').textContent = state.paused ? '▶' : '⏸';
  });
  $('tbar').addEventListener('input', e => {
    const P = PARAMS.spinP;
    state.T = Math.floor(state.T / P) * P + (e.target.value / 2000) * P;
  });
  $('b_back').addEventListener('click', () => { state.T -= 0.05; });
  $('b_fwd').addEventListener('click', () => { state.T += 0.05; });
  $('b_png').addEventListener('click', exportPNG);
  $('b_json').addEventListener('click', () => {
    const json = JSON.stringify({ ...PARAMS, T: +(((state.T % PARAMS.spinP) + PARAMS.spinP) % PARAMS.spinP).toFixed(3) }, null, 2);
    (navigator.clipboard ? navigator.clipboard.writeText(json) : Promise.reject())
      .then(() => toast('settings JSON copied'))
      .catch(() => window.prompt('Copy the settings JSON:', json));
  });
}

window.addEventListener('DOMContentLoaded', () => {
  game = new Phaser.Game({
    type: Phaser.AUTO,
    width: VIEW, height: VIEW,
    transparent: true,
    preserveDrawingBuffer: true,
    parent: 'stage',
    scene: {
      create: function () { sceneCreate.call(this); wireUI(this); },
      update: sceneUpdate,
    },
  });
});


