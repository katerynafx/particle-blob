# Liquid Particles

An interactive WebGL experiment: small droplets fuse into one glass-like liquid blob, and scatter away from your cursor. Click to splash. A live settings panel lets you tune every part of the look and sound.

![Liquid Particles screenshot](docs/screenshot.jpg)

Built with [Three.js](https://threejs.org) (v0.170) and [lil-gui](https://lil-gui.georgealways.com). Single file, no build step, no audio files.

## Run it

```bash
cd particle-blob
python3 -m http.server 5173
# open http://localhost:5173
```

Any static server works (ES modules need `http://`, not `file://`).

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

## Settings panel

Open **Liquid settings** (bottom-right).

- **Save settings** stores your values in this browser (localStorage) and restores them on the next visit.
- **Reset to defaults** clears the saved values.
- **Copy settings (JSON)** copies the current values so you can paste them back into `params` in `index.html` to make them the new defaults.
- Any value can also be set from the URL, e.g. `?metal=1&dispersion=0.3`. URL values win over saved ones.

### Current default settings

<details>
<summary>Show values</summary>

| Group | Setting | Value |
|---|---|---|
| **Shape** | radius | 0.73 |
| | lumpiness | 1.2 |
| | lumpSize | 3 |
| | ripples | 0.6 |
| | morphSpeed | 0.07 |
| | spin | -1 |
| **Particles** | count | 500 |
| | particleSize | 0.185 |
| | sizeVariation | 0.9 |
| | gooey (merge threshold) | 0.98 |
| **Cursor** | repel | 20 |
| | reach | 3.5 |
| | spring | 13.9 |
| | damping | 6.3 |
| **Glass** | refraction | 0.079 |
| | dispersion | 0.14 |
| | bevel | 3.52 |
| | edgeSoftness | 1.81 |
| | volume | 0 |
| | volumeSize | 3.65 |
| | tint | `#3700ff` |
| | tintStrength | 0.15 |
| | specular | 3 |
| **Reflections** | metal | 0 |
| | reflection | 0.56 |
| | fresnel | 0.86 |
| | stripes | 2.18 |
| | stripeSkew | 0.4 |
| | stripeSoft | 0.45 |
| | stripeSpeed | -0.38 |
| | envDark | `#11ff00` |
| | envLight | `#ffffff` |
| **Scene** | background | `#f1f1f1` |
| | backdrop | on |
| | resolution | 1.3 |
| **Sound** | style | future |
| | tempo | 108 |
| | volume | 0.7 |
| | pad | 0.25 |
| | melody (keys + melody) | 0.6 |
| | drums | 0.5 |
| | vinyl (lofi only) | 0.4 |
| | whoosh | 0.5 |
| | plips | 0.6 |
| | reverb | 0.45 |
| | clickBurst | 1.5 |

</details>

## Notes

- Droplet physics runs on the CPU, so around 12,000 particles is the practical ceiling.
- Lower `resolution` if it runs slowly on a weak GPU.
- `?record=1` disables the real-time loop and exposes `window.__tick(dt, x, y)` so a script can render frames deterministically (used to make a video).
