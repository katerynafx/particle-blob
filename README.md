# Liquid Particles

An interactive WebGL experiment: small droplets fuse into one glass-like liquid blob, and scatter away from your cursor. Click to splash. A live settings panel lets you tune every part of the look and sound.

![Liquid Particles screenshot](docs/screenshot.jpg)

Built with [Three.js](https://threejs.org) (v0.170) and [lil-gui](https://lil-gui.georgealways.com), bundled with [Vite](https://vite.dev). No audio files: all sound is synthesized live.

## Quick start

Requires Node 20+.

```bash
npm install
npm run dev        # http://localhost:5173
```

| Command           | What it does                                                  |
| ----------------- | ------------------------------------------------------------- |
| `npm run dev`     | dev server with hot reload                                    |
| `npm run build`   | production build into `dist/` (relative paths, host anywhere) |
| `npm run preview` | serve the production build                                    |
| `npm test`        | unit tests (settings, config consistency, WAV encoder)        |
| `npm run lint`    | ESLint                                                        |
| `npm run format`  | Prettier                                                      |
| `npm run docs`    | regenerate the settings table below from `config/*.json`      |

## Project layout

```
config/
  defaults.json     every default value (the single source of truth)
  controls.json     how each value appears in the panel: group, label, range, step
src/
  main.js           entry: build the app, then start the loop (or record mode)
  app.js            wires simulation, render passes, sound and panel together
  config/           load defaults < saved (localStorage) < URL query
  sim/              particles.js (spring + cursor physics), pointer.js (cursor state)
  render/           field.js (pass 1), glass.js (pass 2), backdrop*.js, stage.js, shaders/*.glsl
  audio/            graph.js (node graph), instruments.js (voices), music.js (sequencer), engine.js
  ui/panel.js       builds the settings panel from controls.json
  record/           ?record=1 mode: deterministic frames, offline audio render, WAV encoder
  styles/main.css
tests/              vitest
docs/               ARCHITECTURE.md, RECORDING.md, screenshot
```

See [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) for how the pieces fit together.

## How it works

1. **Particles (CPU):** ~500 droplets sit on a spring "home" position on a slowly morphing noisy sphere. The cursor pushes them away (harder on fast swipes); springs pull them back. Each droplet has its own spring strength, so they return at different times.
2. **Field pass (GPU):** every droplet is drawn as a soft disc into an offscreen half-float texture, additively. Where discs overlap, the field adds up, so neighbours merge like metaballs.
3. **Shading pass (GPU):** a fullscreen shader thresholds the field to get the liquid silhouette, derives normals from its gradient, then shades it as glass: refraction of the backdrop with chromatic dispersion, fresnel reflections of a striped studio, and specular glints.
4. **Backdrop:** a "FORM" hero layout drawn on a canvas at the window's aspect ratio (so the glass has crisp edges to bend). You can upload your own image in the panel.

## Sound

Everything is **synthesized live with the Web Audio API**: no samples, no files, no licences to worry about. Sound is off until you click **Sound off/on** (browsers block audio before a click).

**Interaction layer (both styles)**

- **Cursor whoosh:** band-passed noise; volume follows cursor speed, pitch follows screen height.
- **Droplet plips:** short upward-chirping sines in A minor pentatonic; pitch follows x position, panned left/right, faster when you move faster.
- **Click splash:** a bubble "bloop", six scattered droplet plips and a soft burst of air.
- **Re-merge bloop:** plays when the blob settles back together.
- The more the cursor disturbs the blob, the brighter and busier the music gets.

**Music styles** (switch in the panel: `Sound → style`)

- **future** (default, 108 BPM): glassy FM bells, an up-and-down arpeggio with a tempo-synced echo, a detuned sawtooth pad with a slow filter sweep, soft kick, clap and glitchy hats. Chords: Am9 → Fmaj7#11 → Cmaj9 → Gadd9.
- **lofi** (78 BPM): swung boom-bap drums, soft electric piano stabs with tape wobble, sparse melody, vinyl crackle, slightly dulled "cassette" tone. Chords: Dm7 → G7 → Cmaj7 → Am7.

All sound goes through one bus with a generated convolution reverb and a compressor.

## Settings

Open **Liquid settings** (bottom-right).

- **Save settings** stores your values in this browser (localStorage) and restores them on the next visit.
- **Reset to defaults** clears the saved values.
- **Copy settings (JSON)** copies the current values. Paste them over `config/defaults.json` to make them the new defaults, then run `npm run docs`.
- Any value can also be set from the URL, e.g. `?metal=1&dispersion=0.3`. URL values win over saved ones.

To add or change a setting, edit `config/defaults.json` (value) and `config/controls.json` (panel entry), and read it from `params` in the code. A test checks that the two files stay in sync.

### Current default settings

<details>
<summary>Show values</summary>

<!-- prettier-ignore-start -->
<!-- settings:start -->

| Group | Setting | Value |
|---|---|---|
| **Shape** | radius | 0.73 |
|  | lumpiness | 1.2 |
|  | lumpSize (lump size) | 3 |
|  | ripples | 0.6 |
|  | morphSpeed (morph speed) | 0.07 |
|  | spin | -1 |
| **Particles** | count | 500 |
|  | particleSize (size) | 0.185 |
|  | sizeVariation (size variation) | 0.9 |
|  | gooey (merge threshold) | 0.98 |
| **Cursor** | repel (push strength) | 20 |
|  | reach (push radius) | 3.5 |
|  | spring (return spring) | 13.9 |
|  | damping (damping (low = bouncy)) | 6.3 |
| **Glass** | refraction | 0.079 |
|  | dispersion (dispersion (color split)) | 0.14 |
|  | bevel (edge bevel) | 3.52 |
|  | edgeSoftness (edge softness) | 1.81 |
|  | dome (dome volume) | 0.7 |
|  | volumeSize (dome size) | 3.65 |
|  | tint | `#3700ff` |
|  | tintStrength (tint strength) | 0.15 |
|  | specular | 3 |
| **Reflections** | metal (chrome amount) | 0 |
|  | reflection (reflection strength) | 0.56 |
|  | fresnel (fresnel power) | 1.05 |
|  | stripes (stripe count) | 0.3 |
|  | stripeSkew (stripe tilt) | -0.43 |
|  | stripeSoft (stripe softness) | 0.45 |
|  | stripeSpeed (stripe drift) | -0.38 |
|  | envDark (dark band) | `#00e1ff` |
|  | envLight (light band) | `#ffffff` |
| **Scene** | background | `#f1f1f1` |
|  | backdrop (test backdrop) | on |
|  | resolution (field resolution) | 1.3 |
| **Sound** | volume | 0.7 |
|  | melody (keys + melody) | 0.6 |
|  | drums | 0.5 |
|  | vinyl (vinyl crackle) | 0.4 |
|  | style | future |
|  | tempo (tempo (bpm)) | 108 |
|  | pad (warm pad) | 0.25 |
|  | whoosh (cursor whoosh) | 0.5 |
|  | plips (droplet plips) | 0.6 |
|  | reverb | 0.45 |
|  | clickBurst (click splash power) | 1.5 |

<!-- settings:end -->
<!-- prettier-ignore-end -->

</details>

## Notes

- Droplet physics runs on the CPU, so around 12,000 particles is the practical ceiling.
- Lower `resolution` if it runs slowly on a weak GPU.
- `?record=1` disables the real-time loop for deterministic video rendering. See [docs/RECORDING.md](docs/RECORDING.md).
