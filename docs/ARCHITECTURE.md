# Architecture

## Frame pipeline

`app.js → tick(dt)` runs once per frame:

1. `Pointer.update` smooths the cursor and measures its speed.
2. `Particles.simulate` moves every droplet (spring toward its home, shoved by the cursor) and returns a _push level_.
3. The push level becomes `disturb` (0..1, fast attack, slow release). It drives how busy the music is.
4. `audio.update` receives `{ disturb, speed, active, x, y }`.
5. `field.sync` / `glass.sync` copy `params` into shader uniforms.
6. `field.render` draws the droplets additively into a half-float render target; `glass.render` shades that field to the screen.

## Settings

`config/defaults.json` is a flat `{ key: value }` map. Flat keys keep `localStorage` and `?key=value` URLs simple.
`config/controls.json` describes the panel: folders, labels, ranges, and the names of handlers (`onChange`, `onFinishChange`, `action`) that `app.js` supplies to `ui/panel.js`.
Precedence at startup: defaults < localStorage < URL query (`src/config/settings.js`).

## Audio

`audio/graph.js` builds the node graph once (bus → dry + reverb → master → compressor). `instruments.js` are one-shot voices, `music.js` is the step sequencer for the two styles, and `engine.js` owns the lifecycle and the per-frame mapping from visuals to sound. The engine can run on a live `AudioContext` or on an `OfflineAudioContext` (video rendering).

## Determinism

Everything that affects a frame depends only on `dt`, the cursor position and `Math.random()` (droplet spring strengths, audio noise). Seed `Math.random` and drive `window.__tick` to get reproducible output, which is how the refactor was checked against the original single-file version.
