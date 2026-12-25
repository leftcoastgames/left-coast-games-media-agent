/**
 * globe.js — LCG monogram planet + tidally-locked chevron orbit.
 * Produces: the Phaser scene — bake/render loop, ship draw, CRT post, export — pure in (params, T).
 * Consumes: LCG (lcg-core.js) and the canvas-2D export twins.
 */
/* The LCG module lives in lcg-core.js (loaded before this script). */
'use strict';
/* =====================================================================
 * Phaser scene — thin consumer. Deterministic: pure function of (params, T).
 * Planet textures: 32 canvases created ONCE, repainted in place on rebake.
 * Ship: drawn per frame on Graphics — the hub's own rendering path.
 */
const PARAMS = {
  colorway: 'radialpop-flat',
  spinP: 3,            // s per revolution (= orbit period — tidal lock)
  atmo: 0.5, shine: 0.5, shineDir: -135, tilt: -20,
  logoW: 0.607, latOff: 0, lonOff: 0, wrap: true,
  crt: { split: 2, scanline: 0.78, vignette: 0.55, bloom: 0.35 },  // fullcrt globes
  shipOn: false,       // ship retired from the brand animation (recipe-locked)
  zoom: 1.1,           // scales planet + orbit together (whole orbit visible)
  orbx: 700, orby: 140, otilt: -30,
  sscale: 1, scolor: '#33ff33', flare: 0,     // flare = hub 'spool' (thrust)
  stars: true, speed: 0.7,
};
const VIEW = 1024;
const PLANET_R = 300;    // on-screen radius at zoom = 1
const BAKE = 800;
const FRAMES = 32;
const FILL = 0.84;       // planet fills 84% of the bake canvas — glow fits
                         // (must match render-loop's FILL: same framing)

let game;
const state = { T: 0, paused: false, eData: null, ew: 0, eh: 0, baking: false };

/** The mulberry32 seeded PRNG — deterministic per seed. */
function mulberry32(a) {
  return function () {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
/** Bake the starfield once onto a canvas texture and lay it at depth 0. */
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

/** The hub's drawHull on Phaser Graphics — the per-frame ship outline. */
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
/** The hub's drawEngineFlame on Graphics — 3-size flicker at 12.5Hz. */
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
/** The canvas-2D twin of drawHullG for exports — identical math. */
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
/** The canvas-2D twin of drawEngineFlameG for exports. */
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
/** Build the scene: stars, the 32 bake canvases, the planet image, the ship graphics. */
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
  const pScale = PLANET_R / ((BAKE / 2 - 2) * FILL);   // texture planet radius → 300px at zoom 1
  S.planet = S.add.image(VIEW / 2, VIEW / 2, 'globe0').setDepth(5).setScale(pScale);
  S.shipFrontG = S.add.graphics().setDepth(10);
  S.shipBackG = S.add.graphics().setDepth(1);
  bakeAll(S);
}

/* CRT post for fullcrt colorways: clean paintFrame → tube-face effect → cut.
 * Planet radius within a bake canvas: BAKE/2 - 2 (paintFrame's margin). */
/** The CRT post for fullcrt colorways: clean paint → tube-face → put back. */
function applyCrtToCanvas(cv, cw, rOverride) {
  const ctx = cv.getContext('2d');
  const id = ctx.getImageData(0, 0, cv.width, cv.height);
  LCG.applyCrtPost(id, cv.width, cv.height, {
    split: PARAMS.crt.split, scanline: PARAMS.crt.scanline,
    vignette: PARAMS.crt.vignette, bloom: PARAMS.crt.bloom,
    cx: cv.width / 2, cy: cv.height / 2,
    r: rOverride ?? (cv.width / 2 - 2) * FILL, pad: 2,
  });
  ctx.putImageData(id, 0, 0);
}

/** Rebake all FRAMES from the logo equirect for the current colorway. */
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
        { atmo: PARAMS.atmo, shine: PARAMS.shine, shineDir: PARAMS.shineDir, tilt: PARAMS.tilt, fill: FILL });
      if (cw.crt) applyCrtToCanvas(S.frameCv[f], cw);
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

/** Advance T, swap the frame texture, draw the ship, sync the time bar. */
function sceneUpdate(time, delta) {
  const S = this;
  if (!state.paused && !state.baking) state.T += (delta / 1000) * PARAMS.speed;
  const P = PARAMS.spinP;
  const tLoc = ((state.T % P) + P) % P;
  const fIdx = Math.floor((tLoc / P) * FRAMES) % FRAMES;
  if (!state.baking && S.textures.exists(`globe${fIdx}`)) S.planet.setTexture(`globe${fIdx}`);
  const z = PARAMS.zoom;
  S.planet.setScale((PLANET_R / ((BAKE / 2 - 2) * FILL)) * z);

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

/** Re-bake the exact frame at full size, transparent, and download it. */
function exportPNG() {
  if (!state.eData) { toast('still baking — one sec'); return; }
  const size = parseInt(document.getElementById('c_exsize').value, 10);
  const P = PARAMS.spinP;
  const tLoc = ((state.T % P) + P) % P;
  const cw = LCG.makeColorways()[PARAMS.colorway];
  // planet occupies the same fraction of the export frame as of the view
  const displayR = size * (2 * PLANET_R * PARAMS.zoom) / VIEW / 2 - 2;
  const pSize = Math.max(8, Math.round(2 * (displayR / FILL + 2)));
  const baked = document.createElement('canvas');
  baked.width = pSize; baked.height = pSize;
  LCG.paintFrame(baked, state.eData, state.ew, state.eh,
    (tLoc / P) * Math.PI * 2, cw,
    { atmo: PARAMS.atmo, shine: PARAMS.shine, shineDir: PARAMS.shineDir, tilt: PARAMS.tilt, fill: FILL });
  if (cw.crt) applyCrtToCanvas(baked, cw);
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

/** Show a 2.2-second toast. */
function toast(msg) {
  const el = document.getElementById('toast');
  el.textContent = msg; el.style.display = 'block';
  clearTimeout(toast._h);
  toast._h = setTimeout(() => { el.style.display = 'none'; }, 2200);
}
/** Wire every control to PARAMS through dotted paths. */
function wireUI(S) {
  const $ = id => document.getElementById(id);
  const setKey = (obj, path, v) => {           // dotted paths → nested ('crt.split')
    const parts = path.split('.');
    let o = obj;
    for (let i = 0; i < parts.length - 1; i++) o = o[parts[i]];
    o[parts[parts.length - 1]] = v;
  };
  const bind = (id, key, onChange) => {
    const el = $(id);
    const upd = () => {
      const v = el.type === 'checkbox' ? el.checked
        : el.type === 'range' ? parseFloat(el.value)
        : el.value;
      setKey(PARAMS, key, v);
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
  bind('c_crtsplit', 'crt.split'); $('c_crtsplit').addEventListener('change', rebake);
  bind('c_crtscan', 'crt.scanline'); $('c_crtscan').addEventListener('change', rebake);
  bind('c_crtvig', 'crt.vignette'); $('c_crtvig').addEventListener('change', rebake);
  bind('c_crtbloom', 'crt.bloom'); $('c_crtbloom').addEventListener('change', rebake);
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
