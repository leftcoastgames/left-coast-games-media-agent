/* globe.js — LCG monogram planet + tidally-locked chevron orbit.
 *
 * The logo maps as ONE plaque: the actual master SVG rasterized onto the
 * sphere's face (ground fill + logo square), rotating through view. The ship
 * is a verbatim port of the hub player: drawHull (5-point platinumbelt
 * chevron) + drawEngineFlame (stroked triangle, 3-size flicker @ 12.5Hz).
 *
 * SPACE_VECTOR contract: makeColorways / loadLogo / paintPlaqueEquirect /
 * paintFrame / hullPoints / shipPose / hash are scene-agnostic.
 */
'use strict';
const LCG = (() => {

  /* Asset URLs resolve against THIS SCRIPT's location (not the page's), so
   * the studio works with the server rooted anywhere. */
  const SCRIPT_BASE = (document.currentScript && document.currentScript.src) || location.href;
  function resolveAsset(rel) { return new URL(rel, SCRIPT_BASE).href; }

  /* ---------- colorways: each IS a master SVG + atmosphere + ground ------- */
  function makeColorways() {
    // local copies, synced from brand/logo-*.svg (http.server can't serve
    // above its root — see README "logo copies")
    return {
      radialpop: { svg: resolveAsset('./logo-master.svg'),    atmo: '#2DE1FC', ground: '#101c2e' },
      vaporwave: { svg: resolveAsset('./logo-vaporwave.svg'), atmo: '#F72585', ground: '#161030' },
      goldfoil:  { svg: resolveAsset('./logo-goldfoil.svg'),  atmo: '#FFD76E', ground: '#2a1018' },
      gameboy:   { svg: resolveAsset('./logo-gameboy.svg'),   atmo: '#9bbc0f', ground: '#0a140a' },
    };
  }

  /* ---------- hub hash (exact port) — drives the flare flicker ------------- */
  function hash(n) {
    const s = Math.sin(n * 127.1 + 311.7) * 43758.5453;
    return s - Math.floor(s);
  }

  function hexToRgb(hex) {
    const n = parseInt(hex.slice(1), 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  }
  function hexWithAlpha(hex, a) {
    const [r, g, b] = hexToRgb(hex);
    return `rgba(${r},${g},${b},${a})`;
  }

  /* ---------- logo loader (cached, awaited — bake-time only, v0-safe) ------ */
  const _logoCache = new Map();
  function loadLogo(url) {
    if (_logoCache.has(url)) return _logoCache.get(url);
    const p = new Promise((res, rej) => {
      const img = new Image();
      img.onload = () => res(img);
      img.onerror = () => {
        _logoCache.delete(url);   // never cache a rejection — allow retry
        rej(new Error('failed to load ' + img.src));
      };
      img.src = url;
    });
    _logoCache.set(url, p);
    return p;
  }

  /* ---------- plaque equirect: ground fill + logo square(s) ----------------
   * 2048×1024. Plaque side = logoW·2048 centered at lonOff/latOff.
   * wrap=true adds a second plaque half a revolution away (always visible).
   * Seam copies at ±W keep plaques intact across the longitude seam.
   */
  function paintPlaqueEquirect(logoImg, cw, p) {
    const W = 2048, H = 1024;
    const cv = document.createElement('canvas');
    cv.width = W; cv.height = H;
    const ctx = cv.getContext('2d');
    ctx.fillStyle = cw.ground;
    ctx.fillRect(0, 0, W, H);
    const S = Math.round(p.logoW * W);
    const cx = Math.round((0.5 + (p.lonOff || 0)) * W);
    const cy = Math.round((0.5 - (p.latOff || 0)) * H);
    const spots = [cx];
    if (p.wrap) spots.push(cx + W / 2);
    for (const base of spots)
      for (let off = -W; off <= W; off += W)
        ctx.drawImage(logoImg, base + off - S / 2, cy - S / 2, S, S);
    return cv;
  }
  /* ---------- in-place sphere frame painter ----------
   * Paints one rotation frame INTO an existing canvas (created once at boot,
   * then refresh()'d — no texture add/remove churn, the v0 killer).
   * Ray-cast per pixel: sphere hit → (lat, lon+spin) → equirect sample,
   * then limb darkening, planetshine, atmosphere rim.
   */
  function paintFrame(cv, eData, ew, eh, spin, cw, opts) {
    const size = cv.width;
    const atmo = opts.atmo, shine = opts.shine;
    const shineDir = (opts.shineDir) * Math.PI / 180;
    const tilt = (opts.tilt) * Math.PI / 180;
    const ctx = cv.getContext('2d');
    const img = ctx.createImageData(size, size);
    const d = img.data;
    const atmoRgb = hexToRgb(cw.atmo);
    const R = size / 2 - 2;
    const cx = size / 2, cy = size / 2;
    const cosT = Math.cos(tilt), sinT = Math.sin(tilt);
    const sx = Math.cos(shineDir), sy = Math.sin(shineDir);
    const shx = sx * cosT - sy * sinT, shy = sx * sinT + sy * cosT;
    for (let py = 0; py < size; py++) {
      const dy0 = (py - cy) / R;
      for (let px = 0; px < size; px++) {
        const dx0 = (px - cx) / R;
        const dx = dx0 * cosT + dy0 * sinT;
        const dy = -dx0 * sinT + dy0 * cosT;
        const r2 = dx * dx + dy * dy;
        const i = (py * size + px) * 4;
        if (r2 > 1.0) { d[i + 3] = 0; continue; }
        const z = Math.sqrt(1 - r2);
        const Y = -dy;                                   // +y screen up = north
        const lat2 = Math.asin(Math.max(-1, Math.min(1, Y)));
        let lon = Math.atan2(dx, z) + spin + Math.PI;   // +π: plaque center faces us at spin 0
        lon = ((lon % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI);
        const u = Math.min(ew - 1, (lon / (2 * Math.PI)) * ew) | 0;
        const v = Math.min(eh - 1, ((Math.PI / 2 - lat2) / Math.PI) * eh) | 0;
        const j = (v * ew + u) * 4;
        let r = eData[j], g = eData[j + 1], b = eData[j + 2];
        const limb = Math.sqrt(r2);
        const dark = 1 - 0.45 * limb * limb * limb;
        r *= dark; g *= dark; b *= dark;
        const lit = Math.max(0, dx * shx + dy * shy) * shine;
        r += 255 * lit * 0.25; g += 255 * lit * 0.25; b += 255 * lit * 0.25;
        const rim = Math.max(0, (limb - 0.82) / 0.18);
        if (rim > 0) {
          const a = rim * rim * atmo;
          r += (atmoRgb[0] - r) * a; g += (atmoRgb[1] - g) * a; b += (atmoRgb[2] - b) * a;
        }
        d[i] = r; d[i + 1] = g; d[i + 2] = b; d[i + 3] = 255;
      }
    }
    ctx.putImageData(img, 0, 0);
    if (atmo > 0) {   // glow ring behind the sphere (transparent bg preserved)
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
  }

  /* ---------- ship: platinumbelt hull, verbatim (render.ts SHIP_PTS) -------
   * 5-point chevron: nose 12, wings ±7.5 at -9, tail-notch corners ±3.75
   * at -6.75. The hub player renders drawHull over drawEngineFlame.
   */
  function hullPoints(scale) {
    return [[12, 0], [-9, -7.5], [-6.75, -3.75], [-6.75, 3.75], [-9, 7.5]]
      .map(([x, y]) => [x * scale, y * scale]);
  }

  function shipPose(t, P, orb) {
    const th = (2 * Math.PI * t) / P;
    const ex = orb.rx * Math.cos(th);
    const ez = orb.ry * Math.sin(th);
    const ot = orb.tilt * Math.PI / 180;
    const x = ex, y = ez * Math.sin(ot), z = ez * Math.cos(ot);
    const dx = -orb.rx * Math.sin(th);
    const dz = orb.ry * Math.cos(th);
    const dy = dz * Math.sin(ot);
    return { x, y, z, rot: Math.atan2(dy, dx), depth: z };
  }

  return { makeColorways, loadLogo, paintPlaqueEquirect, paintFrame,
           hullPoints, shipPose, hash, hexToRgb, hexWithAlpha };
})();
/* =====================================================================
 * Phaser scene — thin consumer. Deterministic: pure function of (params, T).
 * Planet textures: 32 canvases created ONCE, repainted in place on rebake.
 * Ship: drawn per frame on Graphics — the hub's own rendering path.
 */
const PARAMS = {
  colorway: 'radialpop',
  spinP: 4,            // s per revolution (= orbit period — tidal lock)
  atmo: 0.5, shine: 0.55, shineDir: -135, tilt: -14,
  logoW: 0.36, latOff: 0, lonOff: 0, wrap: true,
  shipOn: true,
  zoom: 0.6,           // scales planet + orbit together (whole orbit visible)
  orbx: 560, orby: 210, otilt: -32,
  sscale: 1.9, scolor: '#33ff33', flare: 1,   // flare = hub 'spool' (thrust)
  stars: true, speed: 1,
};
const VIEW = 1024;
const PLANET_R = 300;    // on-screen radius at zoom = 1
const BAKE = 800;
const FRAMES = 32;

let game;
const state = { T: 0, paused: false, eData: null, ew: 0, eh: 0, baking: false };

function mulberry32(a) {
  return function () {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
function makeStars(scene) {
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
  scene.textures.addCanvas('stars', cv);
  return scene.add.image(VIEW / 2, VIEW / 2, 'stars').setDepth(0);
}

/* verbatim hub drawHull + drawEngineFlame on Phaser Graphics (per-frame) */
function drawHullG(g, x, y, angle, scale, color) {
  const c = Math.cos(angle), s = Math.sin(angle);
  const pts = LCG.hullPoints(scale);
  g.lineStyle(2 * scale, parseInt(color.slice(1), 16), 1);
  for (let i = 0; i < pts.length; i++) {
    const a = pts[i], b = pts[(i + 1) % pts.length];
    g.lineBetween(
      x + a[0] * c - a[1] * s, y + a[0] * s + a[1] * c,
      x + b[0] * c - b[1] * s, y + b[0] * s + b[1] * c);
  }
}
function drawEngineFlameG(g, x, y, angle, scale, spool, t) {
  if (spool <= 0.02) return;
  const c = Math.cos(angle), s = Math.sin(angle);
  const tw = (px, py) => [x + px * scale * c - py * scale * s, y + px * scale * s + py * scale * c];
  const flick = [0.55, 0.8, 1.0][Math.floor(t / 0.08) % 3];   // 3 sizes, 12.5Hz
  const apex = tw(-6.75 - 14 * flick, 0);
  const a = tw(-6.75, -3.75);
  const b = tw(-6.75, 3.75);
  g.lineStyle(1.5 * scale, 0xff8800, 0.95);
  g.lineBetween(a[0], a[1], apex[0], apex[1]);
  g.lineBetween(apex[0], apex[1], b[0], b[1]);
}
/* canvas-2D twins for exports — identical math */
function drawHullC(ctx, x, y, angle, scale, color) {
  const c = Math.cos(angle), s = Math.sin(angle);
  const pts = LCG.hullPoints(scale);
  ctx.strokeStyle = color;
  ctx.lineWidth = 2 * scale;
  ctx.beginPath();
  ctx.moveTo(x + pts[0][0] * c - pts[0][1] * s, y + pts[0][0] * s + pts[0][1] * c);
  for (let i = 1; i < pts.length; i++)
    ctx.lineTo(x + pts[i][0] * c - pts[i][1] * s, y + pts[i][0] * s + pts[i][1] * c);
  ctx.closePath();
  ctx.stroke();
}
function drawEngineFlameC(ctx, x, y, angle, scale, spool, t) {
  if (spool <= 0.02) return;
  const c = Math.cos(angle), s = Math.sin(angle);
  const tw = (px, py) => [x + px * scale * c - py * scale * s, y + px * scale * s + py * scale * c];
  const flick = [0.55, 0.8, 1.0][Math.floor(t / 0.08) % 3];
  const apex = tw(-6.75 - 14 * flick, 0);
  const a = tw(-6.75, -3.75);
  const b = tw(-6.75, 3.75);
  ctx.strokeStyle = '#ff8800';
  ctx.globalAlpha = 0.95;
  ctx.lineWidth = 1.5 * scale;
  ctx.beginPath();
  ctx.moveTo(a[0], a[1]);
  ctx.lineTo(apex[0], apex[1]);
  ctx.lineTo(b[0], b[1]);
  ctx.stroke();
  ctx.globalAlpha = 1;
}
/* ---------- scene ---------- */
function sceneCreate() {
  const S = this;
  S.stars = makeStars(S);
  // 32 planet canvases created ONCE — rebakes repaint them in place
  S.frameCv = [];
  for (let f = 0; f < FRAMES; f++) {
    const cv = document.createElement('canvas');
    cv.width = BAKE; cv.height = BAKE;
    S.frameCv.push(cv);
    S.textures.addCanvas(`globe${f}`, cv);
  }
  const pScale = PLANET_R / (BAKE / 2 - 2);   // texture radius → 300px at zoom 1
  S.planet = S.add.image(VIEW / 2, VIEW / 2, 'globe0').setDepth(5).setScale(pScale);
  S.shipFrontG = S.add.graphics().setDepth(10);
  S.shipBackG = S.add.graphics().setDepth(1);
  bakeAll(S);
}

async function bakeAll(S) {
  if (state.baking) return;
  state.baking = true;
  const ov = document.getElementById('baking');
  ov.style.display = 'flex';
  try {
    const cw = LCG.makeColorways()[PARAMS.colorway];
    const img = await LCG.loadLogo(cw.svg);
    const eq = LCG.paintPlaqueEquirect(img, cw, PARAMS);
    state.ew = eq.width; state.eh = eq.height;
    state.eData = eq.getContext('2d').getImageData(0, 0, eq.width, eq.height).data;
    for (let f = 0; f < FRAMES; f++) {
      LCG.paintFrame(S.frameCv[f], state.eData, state.ew, state.eh,
        (f / FRAMES) * Math.PI * 2, cw,
        { atmo: PARAMS.atmo, shine: PARAMS.shine, shineDir: PARAMS.shineDir, tilt: PARAMS.tilt });
      S.textures.get(`globe${f}`).refresh();
      if (f % 8 === 7) await new Promise(r => setTimeout(r));
    }
  } catch (e) {
    console.error('bake failed:', e);
    toast('bake failed — see console (F12)');
  } finally {
    ov.style.display = 'none';
    state.baking = false;
  }
}

/* ---------- update: pure function of (params, T) ---------- */
function sceneUpdate(time, delta) {
  const S = this;
  if (!state.paused && !state.baking) state.T += (delta / 1000) * PARAMS.speed;
  const P = PARAMS.spinP;
  const tLoc = ((state.T % P) + P) % P;
  const fIdx = Math.floor((tLoc / P) * FRAMES) % FRAMES;
  if (!state.baking && S.textures.exists(`globe${fIdx}`)) S.planet.setTexture(`globe${fIdx}`);
  const z = PARAMS.zoom;
  S.planet.setScale((PLANET_R / (BAKE / 2 - 2)) * z);

  const pose = LCG.shipPose(tLoc, P, { rx: PARAMS.orbx, ry: PARAMS.orby, tilt: PARAMS.otilt });
  const sx = VIEW / 2 + pose.x * z, sy = VIEW / 2 + pose.y * z;
  const behind = pose.depth < 0;
  // occlusion is zoom-independent (ratio): behind AND within the silhouette
  const occluded = behind && (pose.x * pose.x + pose.y * pose.y) < (PLANET_R * 0.98) ** 2;
  const g = behind ? S.shipBackG : S.shipFrontG;
  S.shipFrontG.clear(); S.shipBackG.clear();
  if (PARAMS.shipOn && !occluded) {
    drawEngineFlameG(g, sx, sy, pose.rot, PARAMS.sscale, PARAMS.flare, tLoc);  // under
    drawHullG(g, sx, sy, pose.rot, PARAMS.sscale, PARAMS.scolor);              // over
  }

  const bar = document.getElementById('tbar');
  if (document.activeElement !== bar) bar.value = Math.round((tLoc / P) * 2000);
  document.getElementById('tread').textContent = `T ${tLoc.toFixed(2)} / ${P.toFixed(2)}`;
}

/* ---------- export: re-bake the exact frame at full size, transparent ----- */
function exportPNG() {
  if (!state.eData) { toast('still baking — one sec'); return; }
  const size = parseInt(document.getElementById('c_exsize').value, 10);
  const P = PARAMS.spinP;
  const tLoc = ((state.T % P) + P) % P;
  const cw = LCG.makeColorways()[PARAMS.colorway];
  // planet occupies the same fraction of the export frame as of the view
  const pSize = Math.max(8, Math.round(size * (2 * PLANET_R * PARAMS.zoom) / VIEW));
  const baked = document.createElement('canvas');
  baked.width = pSize; baked.height = pSize;
  LCG.paintFrame(baked, state.eData, state.ew, state.eh,
    (tLoc / P) * Math.PI * 2, cw,
    { atmo: PARAMS.atmo, shine: PARAMS.shine, shineDir: PARAMS.shineDir, tilt: PARAMS.tilt });
  const cv = document.createElement('canvas');
  cv.width = size; cv.height = size;
  const ctx = cv.getContext('2d');
  ctx.drawImage(baked, (size - pSize) / 2, (size - pSize) / 2);
  if (PARAMS.shipOn) {
    const pose = LCG.shipPose(tLoc, P, { rx: PARAMS.orbx, ry: PARAMS.orby, tilt: PARAMS.otilt });
    const k = (size / VIEW) * PARAMS.zoom;
    const behind = pose.depth < 0;
    const occluded = behind && (pose.x * pose.x + pose.y * pose.y) < (PLANET_R * 0.98) ** 2;
    if (!occluded) {
      drawEngineFlameC(ctx, size / 2 + pose.x * k, size / 2 + pose.y * k, pose.rot,
        PARAMS.sscale * (size / VIEW), PARAMS.flare, tLoc);
      drawHullC(ctx, size / 2 + pose.x * k, size / 2 + pose.y * k, pose.rot,
        PARAMS.sscale * (size / VIEW), PARAMS.scolor);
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
  // planet look — sliders update PARAMS live, rebake on release
  bind('c_spin', 'spinP');
  bind('c_atmo', 'atmo'); $('c_atmo').addEventListener('change', rebake);
  bind('c_shine', 'shine'); $('c_shine').addEventListener('change', rebake);
  bind('c_shinedir', 'shineDir'); $('c_shinedir').addEventListener('change', rebake);
  bind('c_tilt', 'tilt'); $('c_tilt').addEventListener('change', rebake);
  // plaque placement — rebake on release
  bind('c_logow', 'logoW'); $('c_logow').addEventListener('change', rebake);
  bind('c_latoff', 'latOff'); $('c_latoff').addEventListener('change', rebake);
  bind('c_lonoff', 'lonOff'); $('c_lonoff').addEventListener('change', rebake);
  bind('c_wrap', 'wrap'); $('c_wrap').addEventListener('change', rebake);
  $('c_colorway').addEventListener('change', e => { PARAMS.colorway = e.target.value; rebake(); });
  // ship + composition — instant
  bind('c_ship', 'shipOn');
  bind('c_zoom', 'zoom');
  bind('c_orbx', 'orbx');
  bind('c_orby', 'orby');
  bind('c_otilt', 'otilt');
  bind('c_sscale', 'sscale');
  bind('c_scolor', 'scolor');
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
