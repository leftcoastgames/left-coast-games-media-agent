# Planet Studio

Deterministic Phaser animator for the Left Coast Games planet logo.
Everything on screen is a pure function of **(settings, seed, t)** — pause,
scrub, and frame-step are exact, and an exported PNG reproduces forever from
its settings JSON.

## Run
```sh
cd brand/tools/planet-studio
python3 -m http.server 8080
# open http://localhost:8080
```
(Any static server works — no build step. phaser4.min.js is vendored from
SPACE_VECTOR/hub so it works offline.)

## The loop
1. **Dial** the tuners — planet colors/shine, land size/lat/spin/wobble,
   cloud weather (count/life/size/drift-loops/spiral/break), time ×
2. **Pause**, then **scrub t** (or ±0.05s step) to the frame you love
3. **Export PNG** at 512 / 1024 / 2048 — filename carries the time
   (`hero-t14.37s-1024px.png`)
4. **Copy json** — the winning frame's full settings; paste back any time to
   reproduce it exactly

## Determinism
- Land outline and cloud weather are seeded tables (mulberry32) — same seed,
  same shapes, forever
- Every cloud's birth/life is scheduled from its index: state at time t is
  computed analytically, not accumulated — so scrubbing is frame-exact
- The landmass is pinned to the sphere surface (true orthographic projection):
  it foreshortens at the limb, hugs the rim, and genuinely disappears behind
  the planet, reappearing on the other side. Clouds are surface-pinned the
  same way, with grow → spiral → break → die life-cycles.

## Tuner groups
- **planet**: ocean color, glow ring (width/opacity/color), limb darkening,
  shine position + strength
- **land**: color, size, latitude, spin °/s, wobble, shape seed
- **clouds**: count, life, size, drift loops/life, spiral °, opacity, break
  violence, weather seed
- **sim**: time scale; scrub bar shows the exact t
