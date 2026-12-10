/** Build the Web Audio node graph. Everything routes through `bus` (dry + reverb) into `master`. */

function impulse(ctx, seconds = 2.8, decay = 3) {
  const rate = ctx.sampleRate,
    len = Math.floor(rate * seconds);
  const buf = ctx.createBuffer(2, len, rate);
  for (let ch = 0; ch < 2; ch++) {
    const d = buf.getChannelData(ch);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, decay);
  }
  return buf;
}

/** @returns {object} named nodes shared by the instruments and the engine */
export function createGraph(ctx, params) {
  const g = { ctx };
  const comp = ctx.createDynamicsCompressor();
  g.master = ctx.createGain();
  g.master.gain.value = 0;
  g.master.connect(comp);
  comp.connect(ctx.destination);

  // everything goes through one bus → dry + reverb
  g.bus = ctx.createGain();
  const dry = ctx.createGain();
  dry.gain.value = 0.8;
  g.dull = ctx.createBiquadFilter(); // cassette-style dullness
  g.dull.type = 'lowpass';
  g.dull.frequency.value = 5200;
  g.bus.connect(g.dull);
  g.dull.connect(dry);
  dry.connect(g.master);
  const conv = ctx.createConvolver();
  conv.buffer = impulse(ctx);
  g.wet = ctx.createGain();
  g.wet.gain.value = params.reverb;
  g.bus.connect(conv);
  conv.connect(g.wet);
  g.wet.connect(g.master);

  // chord pad bus (the notes themselves are scheduled per chord)
  g.padFilter = ctx.createBiquadFilter();
  g.padFilter.type = 'lowpass';
  g.padFilter.frequency.value = 900;
  g.padFilter.Q.value = 0.5;
  g.padGain = ctx.createGain();
  g.padGain.gain.value = 0;
  g.padFilter.connect(g.padGain);
  g.padGain.connect(g.bus);

  // cursor whoosh: looped noise through a band-pass
  g.noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
  const nd = g.noiseBuf.getChannelData(0);
  for (let i = 0; i < nd.length; i++) nd[i] = Math.random() * 2 - 1;
  const ns = ctx.createBufferSource();
  ns.buffer = g.noiseBuf;
  ns.loop = true;
  g.noiseFilter = ctx.createBiquadFilter();
  g.noiseFilter.type = 'bandpass';
  g.noiseFilter.Q.value = 0.9;
  g.noiseFilter.frequency.value = 900;
  g.noiseGain = ctx.createGain();
  g.noiseGain.gain.value = 0;
  ns.connect(g.noiseFilter);
  g.noiseFilter.connect(g.noiseGain);
  g.noiseGain.connect(g.bus);
  ns.start();

  // futuristic extras: a feedback echo (tempo-synced in update) and a slow sweep on the pad filter
  g.echoIn = ctx.createGain();
  g.echoDelay = ctx.createDelay(2);
  g.echoDelay.delayTime.value = 0.3;
  const fb = ctx.createGain();
  fb.gain.value = 0.42;
  const elp = ctx.createBiquadFilter();
  elp.type = 'lowpass';
  elp.frequency.value = 3200;
  const eout = ctx.createGain();
  eout.gain.value = 0.5;
  g.echoIn.connect(g.echoDelay);
  g.echoDelay.connect(elp);
  elp.connect(fb);
  fb.connect(g.echoDelay);
  elp.connect(eout);
  eout.connect(g.bus);
  const sweepLfo = ctx.createOscillator();
  sweepLfo.frequency.value = 0.08;
  const sweepG = ctx.createGain();
  sweepG.gain.value = 300;
  sweepLfo.connect(sweepG);
  sweepG.connect(g.padFilter.frequency);
  sweepLfo.start();

  // lofi extras: drums + bass skip the reverb; drums are rolled off on top
  g.drumBus = ctx.createGain();
  g.drumLp = ctx.createBiquadFilter();
  g.drumLp.type = 'lowpass';
  g.drumLp.frequency.value = 6500;
  g.drumBus.connect(g.drumLp);
  g.drumLp.connect(g.master);
  g.lowBus = ctx.createGain();
  g.lowBus.connect(g.master);

  // electric-piano chain: gentle low-pass, into the reverb bus
  g.keysFilter = ctx.createBiquadFilter();
  g.keysFilter.type = 'lowpass';
  g.keysFilter.frequency.value = 2600;
  g.keysFilter.Q.value = 0.4;
  g.keysFilter.connect(g.bus);

  // tape wobble: a slow ±pitch drift that every note listens to
  const wob = ctx.createOscillator();
  wob.frequency.value = 0.4;
  g.wobble = ctx.createGain();
  g.wobble.gain.value = 9; // cents
  wob.connect(g.wobble);
  wob.start();

  // vinyl crackle: sparse random ticks + faint hiss, looped
  const cb = ctx.createBuffer(1, ctx.sampleRate * 3, ctx.sampleRate);
  const cd = cb.getChannelData(0);
  for (let i = 0; i < cd.length; i++) cd[i] = (Math.random() * 2 - 1) * 0.015;
  for (let k = 0; k < 75; k++) {
    const at = Math.floor(Math.random() * (cd.length - 8)),
      amp = 0.25 + Math.random() * 0.75;
    for (let j = 0; j < 6; j++) cd[at + j] += (Math.random() * 2 - 1) * amp * (1 - j / 6);
  }
  const cs = ctx.createBufferSource();
  cs.buffer = cb;
  cs.loop = true;
  const chp = ctx.createBiquadFilter();
  chp.type = 'highpass';
  chp.frequency.value = 1200;
  g.vinylGain = ctx.createGain();
  g.vinylGain.gain.value = 0;
  cs.connect(chp);
  chp.connect(g.vinylGain);
  g.vinylGain.connect(g.master);
  cs.start();

  return g;
}
