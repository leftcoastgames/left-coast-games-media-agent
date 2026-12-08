/* canvas-stub.mjs — minimal canvas/2D-context stubs for headless execution.
 * Used by smoke.mjs (assertions) and render-loop.mjs (frame rendering).
 * putImageData records the ImageData on the ctx (`ctx._img`) for inspection. */
export function makeCtx() {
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
export function makeCanvas(w = 300, h = 150) {
  const cv = { width: w, height: h, _ctx: null };
  cv.getContext = () => (cv._ctx ||= makeCtx());
  return cv;
}
export class StubImage {
  constructor() { this.width = 100; this.height = 100; }
  set src(v) { this._src = v; }
  get src() { return this._src || ''; }
}
