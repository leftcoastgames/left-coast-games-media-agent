// studio.js — deterministic planet animator.
// Everything on screen is a pure function of (P, seed, t): pause, scrub, and
// frame-step are exact, and the exported PNG is reproducible forever from the
// settings JSON. Tuners live in index.html's panel.

const DESIGN = 1024, R = 330, CXp = 512, CYp = 512, DEG = Math.PI / 180;
const CLOUD_MAX = 40, PUFFS = 4;

// ---------------- params ----------------
const DEFAULTS = {
  ocean: '#00e5c7', atmo: '#1b4fa0', ringW: 26, ringOp: 0.5, limbDark: 0.55,
  shineX: 0.35, shineY: 0.28, shineOp: 0.6,
  landColor: '#ff8800', landSize: 1.0, landLat: 6, landSpin: 14, landWobble: 0.35, landSeed: 4,
  cloudCount: 18, cloudLife: 14, cloudSize: 0.16, cloudLoops: 1, cloudSpiral: 60,
  cloudOp: 0.8, cloudBreak: 0.6, cloudSeed: 23,
  timeScale: 1, t: 0,
};
let P = { ...DEFAULTS, playing: true };
const PLANET_KEYS = new Set(['ocean', 'ringW', 'ringOp', 'limbDark', 'shineX', 'shineY', 'shineOp']);
let planetDirty = true;

// ---------------- helpers ----------------
const mulberry32 = (a) => () => { a |= 0; a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const hex2rgb = (h) => { const n = parseInt(h.slice(1), 16); return [n >> 16 & 255, n >> 8 & 255, n & 255]; };
const rgbStr = (rgb) => `rgb(${rgb.map((v) => Math.round(clamp(v, 0, 255))).join(',')})`;
const mixc = (a, b, t) => { const A = hex2rgb(a), B = hex2rgb(b); return rgbStr(A.map((v, i) => v + (B[i] - v) * t)); };

// land outline table per seed (radii + angle jitter, smoothed)
const landTables = {};
function landTable(seed) {
  if (landTables[seed]) return landTables[seed];
  const rnd = mulberry32(seed * 1013 + 77);
  const K = 48, radii = [], jit = [];
  for (let i = 0; i < K; i++) { radii.push(0.55 + rnd() * 0.8); jit.push((rnd() - 0.5) * 0.9); }
  for (let p = 0; p < 2; p++) for (let i = 0; i < K; i++)
    radii[i] = (radii[(i + K - 1) % K] + radii[i] * 2 + radii[(i + 1) % K]) / 4;
  return (landTables[seed] = { radii, jit });
}

// cloud weather table per seed (CLOUD_MAX clouds × PUFFS puffs)
const cloudTables = {};
function cloudTable(seed) {
  if (cloudTables[seed]) return cloudTables[seed];
  const rnd = mulberry32(seed * 6364136 + 11);
  const arr = [];
  for (let i = 0; i < CLOUD_MAX; i++) {
    const c = {
      lat0: (rnd() * 2 - 1) * 38, lon0: rnd() * 360, sz: 0.55 + rnd() * 0.9,
      birthJ: rnd() * 0.15, latPhase: rnd() * 6.283, jx: [], jy: [], jr: [],
    };
    for (let j = 0; j < PUFFS; j++) { c.jx.push(rnd() * 2 - 1); c.jy.push(rnd() * 2 - 1); c.jr.push((rnd() - 0.5) * 60); }
    arr.push(c);
  }
  return (cloudTables[seed] = arr);
}

// orthographic sphere projection → screen
function sph(latDeg, lonDeg) {
  const lat = latDeg * DEG, lon = lonDeg * DEG;
  const x = Math.cos(lat) * Math.cos(lon), y = Math.sin(lat), z = Math.cos(lat) * Math.sin(lon);
  return { x: CXp + x * R, y: CYp - y * R, z };
}

// ---------------- scene state ----------------
let gameRef, scene;
let starsG, glowG, landG, planetImg;
let puffImgs = [], puffsCreated = false;
let scrubbing = false;
let exportSize = 1024;
let tVal, scrubEl;
const EARTHY = { blue: '#1b4fa0', ringW: 13, ringBlur: 9, ringOp: 0.7 };

// ---------------- texture painting (DOM canvas → canvas texture) ----------
// painted synchronously into Phaser canvas textures — no async decode, no polling
function makePlanetCanvas() {
  const cv = document.createElement('canvas'); cv.width = cv.height = 1024;
  const g = cv.getContext('2d');
  const lx = CXp + (P.shineX - 0.5) * 2 * R * 0.55, ly = CYp + (P.shineY - 0.5) * 2 * R * 0.55;
  const grd = g.createRadialGradient(lx, ly, 26, CXp, CYp, R * 1.25);
  grd.addColorStop(0, mixc(P.ocean, '#ffffff', 0.16 + P.shineOp * 0.12));
  grd.addColorStop(0.45, P.ocean);
  grd.addColorStop(0.8, mixc(P.ocean, '#06222c', 0.42 + P.limbDark * 0.3));
  grd.addColorStop(1, mixc(P.ocean, '#041b24', 0.6 + P.limbDark * 0.35));
  g.fillStyle = grd;
  g.beginPath(); g.arc(CXp, CYp, R, 0, Math.PI * 2); g.fill();
  return cv;
}
function makePuffCanvas() {
  const cv = document.createElement('canvas'); cv.width = cv.height = 256;
  const g = cv.getContext('2d');
  const grd = g.createRadialGradient(128, 128, 10, 128, 128, 128);
  grd.addColorStop(0, 'rgba(255,255,255,1)');
  grd.addColorStop(0.35, 'rgba(255,255,255,0.75)');
  grd.addColorStop(0.7, 'rgba(255,255,255,0.28)');
  grd.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = grd;
  g.beginPath(); g.arc(128, 128, 128, 0, Math.PI * 2); g.fill();
  return cv;
}
function repaintPlanetNow() {
  const tex = scene.textures.get('planet');
  const ctx = tex.getContext();
  ctx.clearRect(0, 0, 1024, 1024);
  ctx.drawImage(makePlanetCanvas(), 0, 0);
  tex.refresh();
}

// ---------------- land (surface-pinned blob, true sphere projection) --------
function drawLand(g, t) {
  const tbl = landTable(P.landSeed);
  const K = 48, lon = P.landSpin * t;
  const vis = [];
  for (let i = 0; i < K; i++) {
    const a = (i / K) * Math.PI * 2 + tbl.jit[i] * 0.6;
    const r = 25 * P.landSize * tbl.radii[i];
    const p = sph(P.landLat + r * Math.cos(a), lon + r * Math.sin(a) * 1.35);
    if (p.z <= 0.015) continue;                    // on the far side
    const dx = p.x - CXp, dy = p.y - CYp, d = Math.hypot(dx, dy), lim = R * 0.995;
    if (d > lim) { p.x = CXp + dx / d * lim; p.y = CYp + dy / d * lim; } // hug the limb
    vis.push({ x: p.x, y: p.y });
  }
  g.clear();
  if (vis.length >= 3) {
    g.fillStyle(P.landColor, 1);
    g.fillPoints(vis, true);
  }
}

// ---------------- clouds (grow → spiral → break → die, surface-pinned) ------
function cloudState(tbl, i, t) {
  const LIFE = P.cloudLife, c = tbl[i];
  const birth = i * LIFE / P.cloudCount + c.birthJ * LIFE;
  const age = ((t - birth) % LIFE + LIFE) % LIFE;
  const x = age / LIFE;
  const alpha = smooth(0, 0.18, x) * (1 - smooth(0.8, 1, x));
  const lifecycle = 0.35 + 0.65 * smooth(0, 0.22, x) - 0.45 * smooth(0.86, 1, x);
  const breakAmt = P.cloudBreak * smooth(0.5, 0.92, x);
  const lon = c.lon0 + 360 * P.cloudLoops * x;
  const lat = c.lat0 + 2.5 * Math.sin(x * 6.283 + c.latPhase);
  return { alpha, lifecycle, breakAmt, lon, lat, spin: P.cloudSpiral * x, sz: c.sz, puffs: c };
}

let puffPool = [];
function ensurePuffs() {
  if (puffsCreated || !scene.textures.exists('puff')) return;
  for (let i = 0; i < CLOUD_MAX * PUFFS; i++)
    puffPool.push(scene.add.image(512, 512, 'puff').setOrigin(0.5).setDepth(10 + (i % PUFFS) * 0.01).setVisible(false));
  puffsCreated = true;
}

function updatePuffs(t) {
  ensurePuffs();
  if (!puffsCreated) return;
  const tbl = cloudTable(P.cloudSeed);
  let k = 0;
  for (let i = 0; i < P.cloudCount; i++) {
    const st = cloudState(tbl, i, t);
    const sizeDeg = P.cloudSize * 60 * st.sz;
    for (let j = 0; j < PUFFS; j++) {
      const img = puffPool[k++];
      const c = st.puffs;
      const bJx = st.breakAmt * c.jx[j] * 1.6, bJy = st.breakAmt * c.jy[j] * 1.6;
      const lat = st.lat + c.jy[j] * sizeDeg * 0.35 + bJy;
      const lon = st.lon + c.jx[j] * sizeDeg * 0.55 + bJx + st.spin * 0.05 * (j % 2 ? 1 : -1);
      const p = sph(lat, lon);
      const seen = p.z > 0.06 ? 1 : 0;
      const disp = P.cloudSize * 210 * st.sz * st.lifecycle * (0.55 + 0.45 * p.z);
      img.setVisible(seen && st.alpha > 0.01)
         .setPosition(p.x, p.y)
         .setDisplaySize(disp * 1.25, disp)
         .setAlpha(clamp(st.alpha * P.cloudOp * seen, 0, 1))
         .setAngle(st.spin + c.jr[j] * st.breakAmt);
    }
  }
  for (; k < puffPool.length; k++) puffPool[k].setVisible(false);
}

// ---------------- atmosphere glow (behind the planet) -----------------------
function drawGlow(g) {
  g.clear();
  const steps = 26, base = R + 4;
  const col = Phaser.Display.Color.HexStringToColor(P.atmo).glColor;
  for (let k = 0; k <= steps; k++) {
    const f = k / steps;
    g.lineStyle(6, col, P.ringOp * Math.pow(1 - f, 1.5) * 0.55);
    g.strokeCircle(CXp, CYp, base + f * (P.ringW + 26));
  }
}

// ---------------- Phaser boot ----------------
function create() {
  scene = this; gameRef = game;
  starsG = this.add.graphics().setDepth(-30);
  const rnd = mulberry32(9);
  for (let i = 0; i < 70; i++) {
    starsG.fillStyle(0xf5f3ff, 0.35 + rnd() * 0.55);
    starsG.fillCircle(rnd() * 1024, rnd() * 1024, 0.6 + rnd() * 1.5);
  }
  glowG = this.add.graphics().setDepth(-20);
  landG = this.add.graphics().setDepth(0);
  this.cameras.main.setBackgroundColor('#050a10');
  this.cameras.main.setZoom(exportSize / DESIGN);
  // synchronous canvas textures — planet repaints in place via refresh()
  const planetTex = this.textures.createCanvas('planet', 1024, 1024);
  planetTex.getContext().drawImage(makePlanetCanvas(), 0, 0);
  planetTex.refresh();
  const puffTex = this.textures.createCanvas('puff', 256, 256);
  puffTex.getContext().drawImage(makePuffCanvas(), 0, 0);
  puffTex.refresh();
  planetImg = this.add.image(CXp, CYp, 'planet').setOrigin(0.5).setDepth(-10);
}

function update(time, delta) {
  if (P.playing) P.t += (delta / 1000) * P.timeScale;
  ensurePuffs();
  if (planetDirty) repaintPlanetNow();
  drawGlow(glowG);
  drawLand(landG, P.t);
  updatePuffs(P.t);
  if (!scrubbing) scrubEl.value = P.t;
  tVal.textContent = P.t.toFixed(2) + 's';
}

const game = new Phaser.Game({
  type: Phaser.AUTO,
  width: exportSize, height: exportSize,
  parent: 'stage',
  backgroundColor: '#050a10',
  render: { preserveDrawingBuffer: true, antialias: true },
  scene: { create, update },
});

// ---------------- UI ----------------
const SCHEMA = [
  { group: 'planet' },
  { key: 'ocean', label: 'ocean', type: 'color' },
  { key: 'ringW', label: 'glow width', type: 'range', min: 0, max: 60, step: 1 },
  { key: 'ringOp', label: 'glow opacity', type: 'range', min: 0, max: 1, step: 0.01 },
  { key: 'limbDark', label: 'limb darkening', type: 'range', min: 0, max: 0.9, step: 0.01 },
  { key: 'shineX', label: 'shine x', type: 'range', min: 0, max: 1, step: 0.01 },
  { key: 'shineY', label: 'shine y', type: 'range', min: 0, max: 1, step: 0.01 },
  { key: 'shineOp', label: 'shine', type: 'range', min: 0, max: 1, step: 0.01 },
  { group: 'land' },
  { key: 'landColor', label: 'land', type: 'color' },
  { key: 'landSize', label: 'size', type: 'range', min: 0.4, max: 1.6, step: 0.01 },
  { key: 'landLat', label: 'latitude', type: 'range', min: -40, max: 40, step: 1 },
  { key: 'landSpin', label: 'spin °/s', type: 'range', min: -60, max: 60, step: 0.5 },
  { key: 'landWobble', label: 'wobble', type: 'range', min: 0, max: 1, step: 0.01 },
  { key: 'landSeed', label: 'shape seed', type: 'range', min: 0, max: 99, step: 1 },
  { group: 'clouds' },
  { key: 'cloudCount', label: 'count', type: 'range', min: 2, max: 40, step: 1 },
  { key: 'cloudLife', label: 'life s', type: 'range', min: 4, max: 30, step: 0.5 },
  { key: 'cloudSize', label: 'size', type: 'range', min: 0.05, max: 0.4, step: 0.01 },
  { key: 'cloudLoops', label: 'drift loops/life', type: 'range', min: -3, max: 3, step: 0.5 },
  { key: 'cloudSpiral', label: 'spiral °', type: 'range', min: -240, max: 240, step: 5 },
  { key: 'cloudOp', label: 'opacity', type: 'range', min: 0, max: 1, step: 0.01 },
  { key: 'cloudBreak', label: 'break', type: 'range', min: 0, max: 1, step: 0.01 },
  { key: 'cloudSeed', label: 'weather seed', type: 'range', min: 0, max: 999, step: 1 },
  { group: 'sim' },
  { key: 'timeScale', label: 'time ×', type: 'range', min: 0, max: 4, step: 0.05 },
];

const PANEL_REFS = {};
const fmt = (v) => (typeof v === 'number' ? (Math.abs(v) >= 10 ? v.toFixed(0) : v.toFixed(2)) : v);

function buildUI() {
  const box = document.getElementById('tuners');
  SCHEMA.forEach((item) => {
    if (item.group) {
      const d = document.createElement('div'); d.className = 'grp'; d.textContent = item.group;
      box.appendChild(d); return;
    }
    const row = document.createElement('div'); row.className = 'row';
    const lab = document.createElement('label'); lab.textContent = item.label; row.appendChild(lab);
    let inp;
    if (item.type === 'color') {
      inp = document.createElement('input'); inp.type = 'color'; inp.value = P[item.key];
      inp.addEventListener('input', () => { P[item.key] = inp.value; if (PLANET_KEYS.has(item.key)) planetDirty = true; });
    } else {
      inp = document.createElement('input'); inp.type = 'range';
      inp.min = item.min; inp.max = item.max; inp.step = item.step; inp.value = P[item.key];
      inp.addEventListener('input', () => { P[item.key] = parseFloat(inp.value); if (PLANET_KEYS.has(item.key)) planetDirty = true; });
    }
    const val = document.createElement('span'); val.className = 'val'; val.textContent = fmt(P[item.key]);
    inp.addEventListener('input', () => { val.textContent = fmt(P[item.key]); });
    row.appendChild(inp); row.appendChild(val); box.appendChild(row);
    PANEL_REFS[item.key] = { inp, val };
  });
  scrubEl = document.getElementById('scrub'); tVal = document.getElementById('tVal');
  syncPanel();
}

function syncPanel() {
  for (const k in PANEL_REFS) { PANEL_REFS[k].inp.value = P[k]; PANEL_REFS[k].val.textContent = fmt(P[k]); }
  if (scrubEl) scrubEl.value = P.t;
  if (tVal) tVal.textContent = P.t.toFixed(2) + 's';
}

function wireButtons() {
  const bPause = document.getElementById('bPause');
  const setPause = (paused) => { P.playing = !paused; bPause.textContent = paused ? 'play' : 'pause'; bPause.classList.toggle('on', paused); };
  bPause.addEventListener('click', () => setPause(!P.playing));
  document.getElementById('bStepB').addEventListener('click', () => { setPause(true); P.t = Math.max(0, P.t - 0.05); });
  document.getElementById('bStepF').addEventListener('click', () => { setPause(true); P.t += 0.05; });
  scrubEl.addEventListener('input', () => { scrubbing = true; setPause(true); P.t = parseFloat(scrubEl.value); });
  scrubEl.addEventListener('change', () => { scrubbing = false; });
  document.getElementById('expSize').addEventListener('change', (e) => {
    exportSize = parseInt(e.target.value, 10);
    game.scale.setGameSize(exportSize, exportSize);
    gameRef.cameras.main.setZoom(exportSize / DESIGN);
  });
  document.getElementById('bExport').addEventListener('click', () => {
    const size = exportSize, prevW = game.scale.width, wasStars = starsG.visible;
    starsG.setVisible(false);
    scene.cameras.main.setBackgroundColor('rgba(0,0,0,0)');   // transparent capture
    game.scale.setGameSize(size, size);
    gameRef.cameras.main.setZoom(size / DESIGN);
    setTimeout(() => {
      const url = game.canvas.toDataURL('image/png');
      const a = document.createElement('a');
      a.href = url; a.download = `hero-t${P.t.toFixed(2)}s-${size}px-transparent.png`; a.click();
      game.scale.setGameSize(prevW, prevW);
      gameRef.cameras.main.setZoom(prevW / DESIGN);
      starsG.setVisible(wasStars);
      scene.cameras.main.setBackgroundColor('#050a10');
    }, 250);
  });
  document.getElementById('bCopy').addEventListener('click', () => {
    const txt = JSON.stringify(P, null, 2);
    document.getElementById('jsonBox').value = txt;
    if (navigator.clipboard) navigator.clipboard.writeText(txt).catch(() => {});
  });
  document.getElementById('bLoad').addEventListener('click', () => {
    const box = document.getElementById('jsonBox');
    try { const o = JSON.parse(box.value); P = { ...DEFAULTS, playing: P.playing, ...o }; syncPanel(); planetDirty = true; }
    catch (e) { box.value = 'INVALID JSON'; }
  });
  document.getElementById('bReset').addEventListener('click', () => { P = { ...DEFAULTS, playing: true }; syncPanel(); planetDirty = true; });
}

buildUI();
wireButtons();