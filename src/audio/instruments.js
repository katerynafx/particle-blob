/** One-shot synth voices. Each reads the node graph `g` and live settings `params` when called. */

export const mtof = (m) => 440 * Math.pow(2, (m - 69) / 12);

const ROOT = 220; // A
const SCALE = [0, 3, 5, 7, 10]; // minor pentatonic: every note sounds good together

export function createInstruments(g, params) {
  const ctx = () => g.ctx;

  // soft electric piano: two slightly detuned sines + a short "tine" partial, with tape wobble
  function keys(freq, t, peak, bright) {
    const c = ctx();
    const gain = c.createGain();
    gain.gain.setValueAtTime(0, t);
    gain.gain.linearRampToValueAtTime(peak, t + 0.01);
    gain.gain.exponentialRampToValueAtTime(peak * 0.4, t + 0.4);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + 2.2);
    gain.connect(g.keysFilter);
    [
      [-4, 1],
      [4, 0.7],
    ].forEach(([cents, lvl]) => {
      const o = c.createOscillator();
      o.type = 'sine';
      o.frequency.value = freq;
      o.detune.value = cents;
      g.wobble.connect(o.detune);
      const og = c.createGain();
      og.gain.value = lvl;
      o.connect(og);
      og.connect(gain);
      o.start(t);
      o.stop(t + 2.3);
    });
    const tine = c.createOscillator();
    tine.type = 'sine';
    tine.frequency.value = freq * 4;
    const tg = c.createGain();
    tg.gain.setValueAtTime(0, t);
    tg.gain.linearRampToValueAtTime(0.1 + 0.25 * bright, t + 0.004);
    tg.gain.exponentialRampToValueAtTime(0.0001, t + 0.25);
    tine.connect(tg);
    tg.connect(gain);
    tine.start(t);
    tine.stop(t + 0.3);
  }

  // FM bell: a sine carrier whose pitch is shaken by an inharmonic modulator that fades fast → glassy "ting"
  function glass(freq, t, peak, bright, send) {
    const c = ctx();
    const gain = c.createGain();
    gain.gain.setValueAtTime(0, t);
    gain.gain.linearRampToValueAtTime(peak, t + 0.004);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + 1.6);
    const car = c.createOscillator();
    car.type = 'sine';
    car.frequency.value = freq;
    const mod = c.createOscillator();
    mod.type = 'sine';
    mod.frequency.value = freq * 3.5;
    const mg = c.createGain();
    mg.gain.setValueAtTime(freq * (0.8 + 1.6 * bright), t);
    mg.gain.exponentialRampToValueAtTime(freq * 0.05, t + 0.45);
    mod.connect(mg);
    mg.connect(car.frequency);
    car.connect(gain);
    gain.connect(g.keysFilter);
    if (send) {
      const sg = c.createGain();
      sg.gain.value = 0.6;
      gain.connect(sg);
      sg.connect(g.echoIn);
    }
    car.start(t);
    mod.start(t);
    car.stop(t + 1.7);
    mod.stop(t + 1.7);
  }

  function padChord(chord, t, dur) {
    const c = ctx();
    const fut = params.style === 'future';
    chord.tones.forEach((m) => {
      const voices = fut ? [-8, 8] : [0]; // future: two detuned saws per note = wide, shimmering pad
      voices.forEach((cents) => {
        const o = c.createOscillator();
        o.type = fut ? 'sawtooth' : 'sine';
        o.frequency.value = mtof(m);
        o.detune.value = cents;
        if (!fut) g.wobble.connect(o.detune);
        const peak = fut ? 0.045 : 0.25;
        const gain = c.createGain();
        gain.gain.setValueAtTime(0, t);
        gain.gain.linearRampToValueAtTime(peak, t + 1.2);
        gain.gain.setValueAtTime(peak, t + dur);
        gain.gain.linearRampToValueAtTime(0, t + dur + 1.6);
        o.connect(gain);
        gain.connect(g.padFilter);
        o.start(t);
        o.stop(t + dur + 1.7);
      });
    });
  }

  function noiseHit(t, type, freq, q, peak, decay, dest) {
    const c = ctx();
    const src = c.createBufferSource();
    src.buffer = g.noiseBuf;
    const f = c.createBiquadFilter();
    f.type = type;
    f.frequency.value = freq;
    f.Q.value = q;
    const gain = c.createGain();
    gain.gain.setValueAtTime(0, t);
    gain.gain.linearRampToValueAtTime(peak, t + 0.002);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + decay);
    src.connect(f);
    f.connect(gain);
    gain.connect(dest);
    src.start(t, Math.random());
    src.stop(t + decay + 0.02);
  }

  function kick(t, v) {
    const c = ctx();
    const o = c.createOscillator();
    o.type = 'sine';
    o.frequency.setValueAtTime(130, t);
    o.frequency.exponentialRampToValueAtTime(48, t + 0.13);
    const gain = c.createGain();
    gain.gain.setValueAtTime(0, t);
    gain.gain.linearRampToValueAtTime(0.5 * v * params.drums, t + 0.004);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.38);
    o.connect(gain);
    gain.connect(g.lowBus);
    o.start(t);
    o.stop(t + 0.4);
  }

  function snare(t, v) {
    const c = ctx();
    noiseHit(t, 'bandpass', 1900, 0.8, 0.22 * v * params.drums, 0.16, g.drumBus);
    const o = c.createOscillator();
    o.type = 'triangle';
    o.frequency.value = 185;
    const gain = c.createGain();
    gain.gain.setValueAtTime(0, t);
    gain.gain.linearRampToValueAtTime(0.12 * v * params.drums, t + 0.003);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.1);
    o.connect(gain);
    gain.connect(g.drumBus);
    o.start(t);
    o.stop(t + 0.12);
  }

  function hat(t, v) {
    noiseHit(t, 'highpass', 7000, 0.7, 0.07 * v * params.drums, 0.035, g.drumBus);
  }

  function clap(t, v) {
    for (let k = 0; k < 3; k++)
      noiseHit(t + k * 0.011, 'bandpass', 1500, 1.0, 0.12 * v * params.drums, 0.03, g.drumBus);
    noiseHit(t + 0.03, 'bandpass', 1300, 0.9, 0.12 * v * params.drums, 0.22, g.bus); // tail into the reverb
  }

  function bass(m, t) {
    const c = ctx();
    const o = c.createOscillator();
    o.type = 'sine';
    o.frequency.value = mtof(m);
    const gain = c.createGain();
    gain.gain.setValueAtTime(0, t);
    gain.gain.linearRampToValueAtTime(0.28 * Math.max(params.melody, 0.2), t + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + 1.1);
    o.connect(gain);
    gain.connect(g.lowBus);
    o.start(t);
    o.stop(t + 1.15);
  }

  // a watery "plip": a sine whose pitch chirps upward, panned by cursor x
  function plip(x, speed, delay = 0) {
    const c = ctx();
    const t = c.currentTime + delay;
    const idx = Math.min(9, Math.max(0, Math.floor(x * 10)));
    const semis = SCALE[idx % 5] + 12 * Math.floor(idx / 5);
    const f = ROOT * 2 * Math.pow(2, semis / 12);
    const o = c.createOscillator();
    o.type = 'sine';
    o.frequency.setValueAtTime(f * 0.8, t);
    o.frequency.exponentialRampToValueAtTime(f * 1.25, t + 0.07);
    const gain = c.createGain();
    const peak = params.plips * 0.16 * (0.4 + Math.min(speed / 6, 1));
    gain.gain.setValueAtTime(0, t);
    gain.gain.linearRampToValueAtTime(peak, t + 0.006);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.4);
    const p = c.createStereoPanner();
    p.pan.value = Math.max(-1, Math.min(1, x * 2 - 1));
    o.connect(gain);
    gain.connect(p);
    p.connect(g.bus);
    o.start(t);
    o.stop(t + 0.45);
  }

  function sweep(from, to, dur, peak) {
    const c = ctx();
    const t = c.currentTime;
    const o = c.createOscillator();
    o.type = 'sine';
    o.frequency.setValueAtTime(from, t);
    o.frequency.exponentialRampToValueAtTime(to, t + dur);
    const gain = c.createGain();
    gain.gain.setValueAtTime(0, t);
    gain.gain.linearRampToValueAtTime(peak, t + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(gain);
    gain.connect(g.bus);
    o.start(t);
    o.stop(t + dur + 0.05);
  }

  // click: a bubble "bloop" (fast upward chirp), then a scatter of small droplets and a tiny splash of air
  function splash() {
    const c = ctx();
    const t = c.currentTime;

    const o = c.createOscillator();
    o.type = 'sine';
    o.frequency.setValueAtTime(240, t);
    o.frequency.exponentialRampToValueAtTime(760, t + 0.09);
    const gain = c.createGain();
    const peak = 0.34 * Math.max(params.plips, 0.2);
    gain.gain.setValueAtTime(0, t);
    gain.gain.linearRampToValueAtTime(peak, t + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.38);
    o.connect(gain);
    gain.connect(g.bus);
    o.start(t);
    o.stop(t + 0.42);

    // flying droplets: 6 quiet plips at random times and notes
    for (let i = 0; i < 6; i++) plip(Math.random(), 1.5 + Math.random() * 2, 0.04 + Math.random() * 0.28);

    // a short, soft, high "tss" of air
    const src = c.createBufferSource();
    src.buffer = g.noiseBuf;
    const f = c.createBiquadFilter();
    f.type = 'highpass';
    f.frequency.value = 3500;
    const ng = c.createGain();
    ng.gain.setValueAtTime(0, t);
    ng.gain.linearRampToValueAtTime(0.06 * params.whoosh + 0.01, t + 0.01);
    ng.gain.exponentialRampToValueAtTime(0.0001, t + 0.16);
    src.connect(f);
    f.connect(ng);
    ng.connect(g.bus);
    src.start(t);
    src.stop(t + 0.2);
  }

  return { keys, glass, padChord, kick, snare, hat, clap, bass, plip, sweep, splash };
}
