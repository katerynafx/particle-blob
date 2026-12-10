import { createGraph } from './graph.js';
import { createInstruments } from './instruments.js';
import { createSequencer } from './music.js';

/**
 * Interactive sound, synthesized live with the Web Audio API (no samples, no files).
 * Nothing is created until the first `toggle()`, because browsers block audio before a click.
 */
export function createAudio(params) {
  let g = null;
  let inst = null;
  let seq = null;
  let on = false;
  let lastPlip = 0,
    lastSettle = 0,
    wasHigh = false;

  /** build the engine on a given context (a live one, or an OfflineAudioContext for video) */
  function init(ctx = new (window.AudioContext || window.webkitAudioContext)()) {
    g = createGraph(ctx, params);
    inst = createInstruments(g, params);
    seq = createSequencer(g, inst, params);
  }

  /** called every frame with how the visuals are behaving */
  function update(st) {
    if (!on) return;
    const t = g.ctx.currentTime,
      d = st.disturb;
    g.master.gain.setTargetAtTime(params.volume, t, 0.1);
    g.wet.gain.setTargetAtTime(params.reverb, t, 0.1);
    g.padFilter.frequency.setTargetAtTime(800 + 2400 * Math.pow(d, 0.7), t, 0.1);
    g.padGain.gain.setTargetAtTime(params.pad * (0.12 + 0.1 * d), t, 0.2);
    const fut = params.style === 'future';
    g.vinylGain.gain.setTargetAtTime((fut ? 0 : params.vinyl) * 0.12, t, 0.1);
    g.dull.frequency.setTargetAtTime(fut ? 14000 : 5200, t, 0.1);
    g.drumLp.frequency.setTargetAtTime(fut ? 12000 : 6500, t, 0.1);
    g.keysFilter.frequency.setTargetAtTime(fut ? 7000 : 2600, t, 0.1);
    g.padFilter.Q.setTargetAtTime(fut ? 3 : 0.5, t, 0.1);
    g.wobble.gain.setTargetAtTime(fut ? 0 : 9, t, 0.2);
    g.echoDelay.delayTime.setTargetAtTime((60 / params.tempo) * 0.75, t, 0.1); // dotted-eighth echo
    seq.schedule(d);

    const sp = st.active ? Math.min(st.speed / 5, 1) : 0;
    g.noiseGain.gain.setTargetAtTime(params.whoosh * 0.22 * Math.pow(sp, 1.3), t, 0.06);
    g.noiseFilter.frequency.setTargetAtTime(250 + 2600 * (1 - st.y), t, 0.05);

    if (st.active && st.speed > 0.7 && t - lastPlip > Math.max(0.07, 0.34 - st.speed * 0.05)) {
      lastPlip = t;
      inst.plip(st.x, st.speed);
    }
    if (d > 0.5) wasHigh = true;
    if (wasHigh && d < 0.12 && t - lastSettle > 1.5) {
      // the blob has pulled itself back together
      wasHigh = false;
      lastSettle = t;
      inst.sweep(330, 180, 0.7, 0.12 * Math.max(params.plips, 0.2));
    }
  }

  function splash() {
    if (on) inst.splash();
  }

  function reset() {
    seq?.reset();
  }

  function toggle() {
    if (!g) init();
    on = !on;
    if (on) {
      reset();
      g.ctx.resume();
    } else g.master.gain.setTargetAtTime(0, g.ctx.currentTime, 0.05);
    return on;
  }

  /** run the engine inside an OfflineAudioContext (used by the video renderer) */
  function attach(offlineCtx) {
    init(offlineCtx);
    on = true;
    reset();
  }

  document.addEventListener('visibilitychange', () => {
    if (!g) return;
    if (document.hidden) g.ctx.suspend();
    else if (on) g.ctx.resume();
  });

  return { update, splash, toggle, reset, attach };
}
