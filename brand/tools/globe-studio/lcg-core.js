/* lcg-core.js — the scene-agnostic LCG planet module.
 * Browser: plain script (globe.js consumes global LCG).
 * Node: vm.runInContext under stub globals (see smoke.mjs / render-loop.mjs).
 * SPACE_VECTOR imports this file for its own loading animation.
 */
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
        if (r2 > 1.0) {
          // atmosphere glow ring, IN-BUFFER (identical headless/browser):
          // 0.35·atmo at the limb → 0.12·atmo mid → 0 at 1.16R
          const rr = Math.sqrt(r2) * R;
          if (rr < R * 1.16) {
            const tglow = Math.max(0, Math.min(1, (rr - R * 0.96) / (R * 0.20)));
            const a = (tglow < 0.45
              ? 0.35 - 0.23 * (tglow / 0.45)
              : 0.12 * (1 - (tglow - 0.45) / 0.55)) * atmo;
            d[i] = atmoRgb[0]; d[i + 1] = atmoRgb[1]; d[i + 2] = atmoRgb[2];
            d[i + 3] = Math.round(a * 255);
          } else {
            d[i + 3] = 0;
          }
          continue;
        }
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
if (typeof globalThis !== "undefined") globalThis.LCG = LCG;
