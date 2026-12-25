/**
 * lcg-core.js — the scene-agnostic LCG planet module.
 * Produces: the LCG global — colorways, the painter, the asset resolver — for browser, vm-sandboxed Node, and SPACE_VECTOR.
 * Consumes: document/location for asset URLs in the browser; nothing at load in Node.
 */
const LCG = (() => {

  /* Asset URLs resolve against THIS SCRIPT's location (not the page's), so
   * the studio works with the server rooted anywhere. */
  const SCRIPT_BASE = (document.currentScript && document.currentScript.src) || location.href;
  function resolveAsset(rel) { return new URL(rel, SCRIPT_BASE).href; }

  /* ---------- colorways: lcg4 set — 4 palettes × 4 treatments ------------ *
   * fullcrt is NOT a plaque choice: it renders the flat plaque clean and the
   * CRT effect is applied as a post-process to the whole globe (see
   * applyCrtPost), then circle-cut back to transparency.
   * Plaques are the transparent lcg4 SVGs (ink-mask cut gaps — keylines
   * reveal the ground, which is the palette bg, reproducing the button look).
   * Ground = palette bg (exact color the keylines were designed against).
   * Atmo colors kept from the approved pre-lcg4 look (cyan/magenta/gold/green).
   * Local copies, synced from brand/logo/<palette>/ (http.server can't serve
   * above its root — see README "logo copies").                                   */
  function makeColorways() {
    const PAL = {
      radialpop: { atmo: '#2DE1FC', ground: '#0D1930' },
      vaporwave: { atmo: '#F72585', ground: '#150D33' },
      goldfoil:  { atmo: '#FFD76E', ground: '#1A1206' },
      gameboy:   { atmo: '#9bbc0f', ground: '#0F380F' },
    };
    const VARIANTS = ['01_flat', '02_outline', '03_fillstroke', '13_fullcrt'];
    const out = {};
    for (const [pal, pc] of Object.entries(PAL)) {
      for (const v of VARIANTS) {
        const variant = v.replace(/^\d+_/, '');            // flat/outline/fillstroke/fullcrt
        const key = pal + '-' + variant;
        out[key] = {
          svg: resolveAsset(`./lcg4_${v}_transparent_${pal}.svg`),
          atmo: pc.atmo,
          ground: pc.ground,
          crt: variant === 'fullcrt',
        };
      }
    }
    return out;
  }


  /* ---------- circle cut: alpha → 0 beyond r+pad, feathered at the edge --- *
   * The <img> webp path: animated-webp delta rects erase the constant glow
   * ring in browsers, so the img flavor is a hard-edged disc — nothing left
   * for the rects to erase. (webm keeps the soft fade; VP9 alpha is safe.) */
  function cutCircle(img, w, h, o) {
    const pad = o.pad ?? 2, feather = o.feather ?? 1.5;
    const cx = o.cx ?? w / 2, cy = o.cy ?? h / 2, r = o.r ?? Math.min(w, h) / 2;
    const edge = r + pad;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const i = (y * w + x) * 4;
      const d = Math.hypot(x - cx, y - cy);
      if (d >= edge) { img.data[i + 3] = 0; continue; }          // outside: void
      if (d <= edge - feather) continue;                          // inside: untouched
      const t = 1 - (d - (edge - feather)) / feather;             // feather band
      img.data[i + 3] = Math.round(img.data[i + 3] * Math.max(0, Math.min(1, t)));
    }
    return img;
  }

  /* ---------- CRT post-process: fullcrt globes (tube-face effect) --------- *
   * Applied to a clean rendered frame: chromatic split, phosphor bloom,
   * scanlines, vignette — then a hard circle cut back to transparency.
   * opts: { split: px, scanline: mult, vignette: strength, bloom: strength,
   *         cx, cy, r, pad }  — r = planet radius in px, pad = feather room. */
  function applyCrtPost(img, w, h, o) {
    const split = o.split || 0, scanM = o.scanline ?? 0.78,
          vig = o.vignette ?? 0, bloom = o.bloom ?? 0,
          pad = o.pad ?? 2;
    const cx = o.cx ?? w / 2, cy = o.cy ?? h / 2, r = o.r ?? Math.min(w, h) / 2;
    /* true copy: Buffer#slice() is a VIEW in Node — sharing memory let the
     * split cascade read already-overwritten pixels (B channel zeroed). */
    const src = new Uint8ClampedArray(img.data);
    // 1. chromatic split (R from +split, B from -split)
    if (split > 0) {
      for (let y = 0; y < h; y++) {
        const row = y * w;
        for (let x = 0; x < w; x++) {
          const i = (row + x) * 4;
          const xr = Math.min(w - 1, x + split), xb = Math.max(0, x - split);
          img.data[i] = src[(row + xr) * 4];
          img.data[i + 2] = src[(row + xb) * 4 + 2];
        }
      }
    }
    // 2. phosphor bloom: bright-pass → 2-pass box blur → additive
    if (bloom > 0) {
      const bl = new Float32Array(w * h);
      for (let p = 0; p < w * h; p++) {
        const i = p * 4;
        if ((src[i] + src[i + 1] + src[i + 2]) / 3 > 192)
          bl[p] = Math.min(255, (src[i] + src[i + 1] + src[i + 2]) / 3 - 192) / 63;
      }
      const tmp = new Float32Array(w * h), R = 3;
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {   // horizontal
        let s = 0, n = 0;
        for (let d = -R; d <= R; d++) { const xx = x + d; if (xx >= 0 && xx < w) { s += bl[y * w + xx]; n++; } }
        tmp[y * w + x] = s / n;
      }
      for (let x = 0; x < w; x++) for (let y = 0; y < h; y++) {   // vertical
        let s = 0, n = 0;
        for (let d = -R; d <= R; d++) { const yy = y + d; if (yy >= 0 && yy < h) { s += tmp[yy * w + x]; n++; } }
        const p = y * w + x, i = p * 4, a = (s / n) * bloom * 255;
        img.data[i] = Math.min(255, img.data[i] + a);
        img.data[i + 1] = Math.min(255, img.data[i + 1] + a);
        img.data[i + 2] = Math.min(255, img.data[i + 2] + a);
      }
    }
    // 3. scanlines + vignette (tube face only) — the circle cut is cutCircle
    const scanPeriod = Math.max(2, Math.round(h / 341));          // ~3px @1024
    for (let y = 0; y < h; y++) {
      const inScan = (y % scanPeriod) === 0 ? scanM : 1;
      for (let x = 0; x < w; x++) {
        const i = (y * w + x) * 4;
        const dpx = Math.hypot(x - cx, y - cy);
        if (dpx >= r) continue;                                   // pad zone: spill survives
        const d = dpx / r;
        const v = 1 - vig * Math.pow(Math.max(0, d - 0.55) / 0.45, 1.6);
        const m = inScan * v;                                     // scanlines · vignette
        img.data[i] *= m; img.data[i + 1] *= m; img.data[i + 2] *= m;
      }
    }
    return cutCircle(img, w, h, { cx, cy, r, pad, feather: 1.5 });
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
    /* fill < 1 reserves margin so the glow ramp (→ 1.16R) fits inside the
     * bake canvas instead of being clipped at the edge (planet radius R). */
    const R = (size / 2 - 2) * (opts.fill ?? 1);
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

  return { makeColorways, loadLogo, paintPlaqueEquirect, paintFrame, cutCircle,
           applyCrtPost, hullPoints, shipPose, hash, hexToRgb, hexWithAlpha };
})();
if (typeof globalThis !== "undefined") globalThis.LCG = LCG;
