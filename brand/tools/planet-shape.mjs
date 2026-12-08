// planet-shape.mjs — the ONE geometry source for the planet logo.
// Base shape: v8 'horn' (owner pick, 2026-12-08). Land ≈ ⅓ of the logo width
// (right), ocean ≈ ⅔ (left) — the coast corridor is shifted east accordingly.

export const CX = 256, CY = 256, R = 210;
export const CYAN = '#00ffcc', ORANGE = '#ff8800';

// anchor space: x 0..100 (0=ocean edge, 100=inland), y 0..100 (top→bottom)
// mapped into: x 270..420 — the coast corridor at the ⅓ land line (land east)
export const mapPt = ([ax, ay]) => [270 + ax * 1.5, 40 + ay * 4.3];

// Catmull-Rom (open) → cubic bezier path, then closed east of the disc
// (the clip-to-disc handles the far side; the closure just has to overrun it)
export function coastPath(anchors) {
  const pts = anchors.map(mapPt);
  let d = `M ${pts[0][0].toFixed(1)} ${pts[0][1].toFixed(1)} `;
  for (let i = 0; i + 1 < pts.length; i++) {
    const p0 = pts[Math.max(i - 1, 0)], p1 = pts[i], p2 = pts[i + 1], p3 = pts[Math.min(i + 2, pts.length - 1)];
    const c1x = p1[0] + (p2[0] - p0[0]) / 6, c1y = p1[1] + (p2[1] - p0[1]) / 6;
    const c2x = p2[0] - (p3[0] - p1[0]) / 6, c2y = p2[1] - (p3[1] - p1[1]) / 6;
    d += `C ${c1x.toFixed(1)} ${c1y.toFixed(1)} ${c2x.toFixed(1)} ${c2y.toFixed(1)} ${p2[0].toFixed(1)} ${p2[1].toFixed(1)} `;
  }
  const last = pts[pts.length - 1], first = pts[0];
  d += `L 700 ${last[1].toFixed(1)} L 700 ${first[1].toFixed(1)} Z`;
  return d;
}

// the locked base (planet-gen's sheet keeps its own 12 for comparison)
export const BASE = { n: 8, name: 'horn', rot: -15,
  pts: [[50,0],[35,20],[25,35],[60,48],[85,55],[70,70],[35,85],[55,100]] };
