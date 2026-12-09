#!/usr/bin/env node
/* render-loop.mjs — headless looping-animation renderer for the LCG globe.
 *
 * Renders every colorway from brand/globe-recipe.json as a frame sequence
 * (transparent background), then assembles APNG + alpha-WebM via ffmpeg.
 *
 *   node render-loop.mjs [--size 1024] [--frames 60] [--apng-size 512]
 *
 * Pipeline per colorway: inkscape rasterizes the logo SVG → pure-Node PNG
 * decode → equirect buffer (ground + plaque) → LCG.paintFrame (ray-cast,
 * identical math to the browser) → pure-Node PNG encode → ffmpeg.
 */
import fs from 'fs';
import path from 'path';
import vm from 'vm';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { makeCanvas, StubImage } from './canvas-stub.mjs';
import { encode as pngEncode, decode as pngDecode } from './png.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const args = process.argv.slice(2);
const opt = (name, def) => {
  const i = args.indexOf('--' + name);
  return i >= 0 ? args[i + 1] : def;
};
const SIZE = parseInt(opt('size', '1024'), 10);
const FRAMES = parseInt(opt('frames', '60'), 10);
const APNG_SIZE = parseInt(opt('apng-size', '512'), 10);
const RECIPE = JSON.parse(fs.readFileSync(path.join(HERE, '../../globe-recipe.json'), 'utf8'));
const ANIM_DIR = path.join(HERE, '../../animations');
const FRAME_DIR = '/tmp/globe-frames';

/* ---- LCG module under stubs (same trick as smoke.mjs) ---- */
const core = fs.readFileSync(path.join(HERE, 'lcg-core.js'), 'utf8');
const sandbox = {
  document: {
    currentScript: { src: 'file://' + path.join(HERE, 'lcg-core.js') },
    createElement: (tag) => (tag === 'canvas' ? makeCanvas() : {}),
    getElementById: () => null,
  },
  Image: StubImage,
  location: { href: 'file://' + HERE + '/' },
  window: { addEventListener() {} },
  Phaser: { AUTO: 0, Game: class {} },
  URL, Uint8ClampedArray, setTimeout, clearTimeout, console, navigator: {},
};
vm.createContext(sandbox);
vm.runInContext(core + '\n;globalThis.__LCG__ = LCG;', sandbox, { filename: 'lcg-core.js' });
const LCG = sandbox.__LCG__;
const hexToRgb = LCG.hexToRgb;

/* ---- equirect builder: ground + plaque blit (1:1, alpha over ground) ---- */
function buildEquirect(plaque, cw, p) {
  const W = 2048, H = 1024;
  const out = new Uint8ClampedArray(W * H * 4);
  const [gr, gg, gb] = hexToRgb(cw.ground);
  for (let i = 0; i < W * H; i++) {
    out[i * 4] = gr; out[i * 4 + 1] = gg; out[i * 4 + 2] = gb; out[i * 4 + 3] = 255;
  }
  const S = Math.round(p.logoW * W);
  const cx = Math.round((0.5 + (p.lonOff || 0)) * W);
  const cy = Math.round((0.5 - (p.latOff || 0)) * H);
  const spots = [cx];
  if (p.wrap) spots.push(cx + W / 2);
  const sw = plaque.width;
  for (const base of spots) {
    for (let off = -W; off <= W; off += W) {
      const x0 = base + off - (S >> 1), y0 = cy - (S >> 1);
      for (let y = 0; y < S; y++) {
        const dy = y0 + y;
        if (dy < 0 || dy >= H) continue;
        const sy = Math.min(plaque.height - 1, y);
        for (let x = 0; x < S; x++) {
          const dx = x0 + x;
          if (dx < 0 || dx >= W) continue;
          const si = (sy * sw + Math.min(sw - 1, x)) * 4;
          const di = (dy * W + dx) * 4;
          const a = plaque.data[si + 3] / 255;
          out[di] = plaque.data[si] * a + out[di] * (1 - a);
          out[di + 1] = plaque.data[si + 1] * a + out[di + 1] * (1 - a);
          out[di + 2] = plaque.data[si + 2] * a + out[di + 2] * (1 - a);
          out[di + 3] = 255;
        }
      }
    }
  }
  return out;
}
/* ---- one rotation frame at SIZE, planet scaled like the studio view ---- */
const FILL = RECIPE.fill ?? 0.84;        // planet fills 84% of the bake canvas —
                                         // the glow ramp (→ 1.16R) fits inside
function renderFrame(eData, cw, spin, size) {
  /* planet DISPLAY radius in the output frame (unchanged framing): */
  const displayR = size * (2 * 300 * RECIPE.zoom) / 1024 / 2 - 2;
  const pSize = Math.round(2 * (displayR / FILL + 2));   // bake canvas w/ glow room
  const baked = makeCanvas(pSize, pSize);
  LCG.paintFrame(baked, eData, 2048, 1024, spin, cw, {
    atmo: RECIPE.atmo, shine: RECIPE.shine, shineDir: RECIPE.shineDir, tilt: RECIPE.tilt,
    fill: FILL,
  });
  const frame = baked.getContext()._img.data;
  const out = Buffer.alloc(size * size * 4);
  const x0 = (size - pSize) >> 1, y0 = (size - pSize) >> 1;
  for (let y = 0; y < pSize; y++) {
    out.set(
      frame.subarray(y * pSize * 4, (y + 1) * pSize * 4),
      ((y0 + y) * size + x0) * 4
    );
  }
  return out;
}
/* CRT cut circle = the planet's display radius (unchanged by the bake fill) */
const crtOpts = (size) => {
  const r = size * (2 * 300 * RECIPE.zoom) / 1024 / 2 - 2;
  const c = RECIPE.crt || {};
  return {
    split: c.split ?? 2, scanline: c.scanline ?? 0.78,
    vignette: c.vignette ?? 0.55, bloom: c.bloom ?? 0.35,
    cx: size / 2, cy: size / 2, r, pad: 2,
  };
};

/* ---- per colorway ---- */
const colorways = LCG.makeColorways();
const STILLS = path.join(HERE, '../../exports/globe');
fs.mkdirSync(ANIM_DIR, { recursive: true });
fs.mkdirSync(STILLS, { recursive: true });
const names = Object.keys(colorways).filter(n => {
  const only = opt('only', null) || RECIPE.only;            // CLI --only a,b,c overrides recipe
  return !only || only.split(',').map(s => s.trim()).includes(n);
});
const frameFile = (dir, f) => path.join(dir, `f${String(f).padStart(3, '0')}.png`);

for (const name of names) {
  const cw = colorways[name];
  const t0 = Date.now();
  const fdir = path.join(FRAME_DIR, name);
  fs.rmSync(fdir, { recursive: true, force: true });
  fs.mkdirSync(fdir, { recursive: true });

  if (cw.crt) {
    // CRT globes = the flat variant's clean frames + post-process + circle cut.
    // Object insertion order guarantees the same palette's -flat ran earlier.
    const srcDir = path.join(FRAME_DIR, name.replace(/-fullcrt$/, '-flat'));
    console.log(`▶ ${name} (CRT post over ${path.basename(srcDir)} frames)`);
    if (!fs.existsSync(srcDir)) throw new Error(`CRT needs clean frames in ${srcDir} — render the flat variant first`);
    for (let f = 0; f < FRAMES; f++) {
      const img = pngDecode(fs.readFileSync(frameFile(srcDir, f)));
      LCG.applyCrtPost(img, img.width, img.height, crtOpts(img.width));   // img = {width,height,data}
      fs.writeFileSync(frameFile(fdir, f), pngEncode(img.width, img.height, img.data));
      if (f % 10 === 9) console.log(`   post ${f + 1}/${FRAMES}`);
    }
  } else {
    console.log(`▶ ${name}`);
    // 1. rasterize the logo SVG at plaque resolution
    const plaquePx = Math.round(RECIPE.logoW * 2048);
    const plaquePng = path.join(HERE, `_plaque-${name}.png`);
    execFileSync('inkscape', [fileURLToPath(cw.svg), '--export-type=png',
      `--export-width=${plaquePx}`, `--export-height=${plaquePx}`, `--export-filename=${plaquePng}`]);
    const plaque = pngDecode(fs.readFileSync(plaquePng));
    fs.unlinkSync(plaquePng);
    // 2. equirect
    const eData = buildEquirect(plaque, cw, RECIPE);
    // 3. frames
    for (let f = 0; f < FRAMES; f++) {
      const rgba = renderFrame(eData, cw, (f / FRAMES) * Math.PI * 2, SIZE);
      fs.writeFileSync(frameFile(fdir, f), pngEncode(SIZE, SIZE, rgba));
      if (f % 10 === 9) console.log(`   frame ${f + 1}/${FRAMES}`);
    }
  }

  // 4. hero stills at RECIPE.T (transparent) — post-processed for fullcrt
  const heroF = Math.round((RECIPE.T / RECIPE.spinP) * FRAMES) % FRAMES;
  fs.copyFileSync(frameFile(fdir, heroF), path.join(STILLS, `globe-${name}-1024.png`));
  execFileSync('ffmpeg', ['-y', '-i', path.join(STILLS, `globe-${name}-1024.png`),
    '-vf', 'scale=512:512:flags=lanczos', path.join(STILLS, `globe-${name}-512.png`)]);

  // 5. flavors: transparent + white/black flattened (player-safe)
  const flavors = Array.isArray(RECIPE.flavors) && RECIPE.flavors.length
    ? RECIPE.flavors : ['transparent', 'white', 'black'];
  const fps = FRAMES / RECIPE.spinP;
  const mb = f => (fs.statSync(f).size / 1048576).toFixed(2);
  const encodeWebm = (srcDir, suffix) => {
    const webm = path.join(ANIM_DIR, `globe-${name}${suffix}.webm`);
    execFileSync('ffmpeg', ['-y', '-framerate', String(fps), '-i', path.join(srcDir, 'f%03d.png'),
      '-c:v', 'libvpx-vp9', '-pix_fmt', 'yuva420p', '-b:v', '3M', '-auto-alt-ref', '0', webm]);
    return `${path.basename(webm)} ${mb(webm)}MB`;
  };
  const encodeWebp = (srcDir, suffix, q) => {
    const webp = path.join(ANIM_DIR, `globe-${name}${suffix}-512.webp`);
    execFileSync('ffmpeg', ['-y', '-framerate', String(fps), '-i', path.join(srcDir, 'f%03d.png'),
      '-vf', `scale=${APNG_SIZE}:${APNG_SIZE}:flags=lanczos`, '-c:v', 'libwebp_anim',
      '-lossless', '0', '-q:v', q, '-loop', '0', webp]);
    return `${path.basename(webp)} ${mb(webp)}MB`;
  };
  const doneMsg = [];
  for (const flavor of flavors) {
    if (flavor === 'transparent') {
      /* transparent splits by consumer: the webm keeps the full fade (VP9
       * alpha composites it correctly in <video>), but the webp <img> is the
       * circle CUTOUT — animated-webp delta rects erase the constant glow
       * ring in browsers, so the img flavor is a hard-edged disc with
       * nothing for the rects to erase (and q100 for the alpha ramp — see
       * the README alpha-trap note). */
      const fdirC = `${fdir}-cut`;
      fs.rmSync(fdirC, { recursive: true, force: true });
      fs.mkdirSync(fdirC, { recursive: true });
      const cutR = crtOpts(SIZE).r;
      for (let f = 0; f < FRAMES; f++) {
        const img = pngDecode(fs.readFileSync(frameFile(fdir, f)));
        LCG.cutCircle(img, img.width, img.height, { cx: img.width / 2, cy: img.height / 2, r: cutR, pad: 2 });
        fs.writeFileSync(frameFile(fdirC, f), pngEncode(img.width, img.height, img.data));
      }
      doneMsg.push(encodeWebm(fdir, ''), encodeWebp(fdirC, '', 100));
    } else {
      const bg = flavor === 'white' ? [255, 255, 255] : [0, 0, 0];
      const fdirF = `${fdir}-${flavor}`;
      fs.rmSync(fdirF, { recursive: true, force: true });
      fs.mkdirSync(fdirF, { recursive: true });
      for (let f = 0; f < FRAMES; f++) {
        const img = pngDecode(fs.readFileSync(frameFile(fdir, f)));
        const d = img.data;
        for (let p = 0; p < img.width * img.height; p++) {
          const i = p * 4, a = d[i + 3] / 255;      // alpha-over onto the flavor bg
          d[i] = d[i] * a + bg[0] * (1 - a);
          d[i + 1] = d[i + 1] * a + bg[1] * (1 - a);
          d[i + 2] = d[i + 2] * a + bg[2] * (1 - a);
          d[i + 3] = 255;
        }
        fs.writeFileSync(frameFile(fdirF, f), pngEncode(img.width, img.height, d));
      }
      doneMsg.push(encodeWebm(fdirF, `-${flavor}`), encodeWebp(fdirF, `-${flavor}`, 75));
    }
  }
  console.log(`   done (${((Date.now() - t0) / 1000).toFixed(0)}s):\n     ` + doneMsg.join('\n     '));
}
console.log(`\nloops rendered → ${ANIM_DIR}\nstills → ${STILLS}`);
