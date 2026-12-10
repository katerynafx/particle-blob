import { mtof } from './instruments.js';

// generative lofi: Dm7 – G7 – Cmaj7 – Am7
const CHORDS_LOFI = [
  { root: 38, tones: [53, 57, 60, 64] }, // Dm7   (F A C E)
  { root: 43, tones: [53, 59, 62, 67] }, // G7    (F B D G)
  { root: 36, tones: [52, 55, 59, 64] }, // Cmaj7 (E G B E)
  { root: 45, tones: [55, 60, 64, 67] }, // Am7   (G C E G)
];

// futuristic: glassy FM bells, echoing arpeggio, detuned saw pad, tight electronic drums
const CHORDS_FUTURE = [
  { root: 45, tones: [57, 60, 64, 67, 71] }, // Am9
  { root: 41, tones: [53, 57, 60, 64, 71] }, // Fmaj7#11
  { root: 48, tones: [55, 59, 62, 64, 67] }, // Cmaj9
  { root: 43, tones: [55, 59, 62, 69] }, // G add9
];

const chordPool = (c) => c.tones.flatMap((m) => [m + 12, m + 24]).sort((a, b) => a - b);

/**
 * Step sequencer: schedules sixteenth-note steps a little ahead of the audio clock.
 * `d` (0..1) is how much the blob is being disturbed; the music gets busier with it.
 */
export function createSequencer(g, inst, params) {
  let nextT = 0,
    step = 0,
    lastIdx = 3,
    arpI = 0,
    arpDir = 1;

  function scheduleLofi(d) {
    const ctx = g.ctx;
    const stepDur = 60 / params.tempo / 4;
    const ahead = ctx.currentTime + 0.2;
    if (nextT < ctx.currentTime) nextT = ctx.currentTime + 0.05;
    while (nextT < ahead) {
      const s = step % 16;
      const c = CHORDS_LOFI[Math.floor(step / 32) % CHORDS_LOFI.length]; // chord changes every 2 bars
      const t = nextT + (s % 4 === 2 ? stepDur * 0.3 : 0); // swing the off-beat eighths

      if (step % 32 === 0) inst.padChord(c, nextT, stepDur * 32);

      // boom-bap drums
      if (s === 0 || s === 10 || (s === 7 && Math.random() < 0.3)) inst.kick(t, s === 0 ? 1 : 0.75);
      if (s === 4 || s === 12) inst.snare(t, 0.85 + Math.random() * 0.15);
      if (s % 2 === 0 && Math.random() > 0.1) inst.hat(t, (s % 4 === 0 ? 0.6 : 1) * (0.6 + Math.random() * 0.4));
      if (s === 0 || (s === 10 && Math.random() < 0.6)) inst.bass(c.root, t);

      // electric-piano chord stabs on 1 and the "and" of 2
      if (s === 0 || (s === 6 && Math.random() < 0.7)) {
        c.tones.forEach((m, i) => inst.keys(mtof(m), t + i * 0.014, 0.05 * params.melody * (s === 0 ? 1 : 0.65), d));
      }

      // melody: sparse, stepwise through the chord tones; busier when the blob is disturbed
      if (s % 2 === 0 && Math.random() < 0.28 + 0.35 * d) {
        const pool = chordPool(c);
        lastIdx = Math.max(
          0,
          Math.min(
            pool.length - 1,
            Math.random() < 0.65
              ? lastIdx + (Math.random() < 0.5 ? -1 : 1) * (1 + (Math.random() < 0.25 ? 1 : 0))
              : Math.floor(Math.random() * pool.length),
          ),
        );
        inst.keys(
          mtof(pool[lastIdx]),
          t + (Math.random() - 0.5) * 0.02,
          0.1 * params.melody * (0.5 + Math.random() * 0.5),
          d,
        );
      }
      step++;
      nextT += stepDur;
    }
  }

  function scheduleFuture(d) {
    const ctx = g.ctx;
    const stepDur = 60 / params.tempo / 4;
    const ahead = ctx.currentTime + 0.2;
    if (nextT < ctx.currentTime) nextT = ctx.currentTime + 0.05;
    while (nextT < ahead) {
      const s = step % 16,
        t = nextT;
      const c = CHORDS_FUTURE[Math.floor(step / 32) % CHORDS_FUTURE.length];

      if (step % 32 === 0) inst.padChord(c, t, stepDur * 32);

      // drums: soft kick on 1 and 3, clap on 2 and 4, glitchy sixteenth hats
      if (s === 0 || s === 8 || (s === 14 && Math.random() < 0.35)) inst.kick(t, s === 0 ? 1 : 0.8);
      if (s === 4 || s === 12) inst.clap(t, 0.9);
      if (Math.random() < 0.55) inst.hat(t, (s % 4 === 2 ? 1 : 0.5) * (0.5 + Math.random() * 0.5));
      if (s === 0 || s === 6 || (s === 10 && Math.random() < 0.6)) inst.bass(c.root, t);

      // arpeggio: walks up and down through the chord tones, with echo; busier when the blob is disturbed
      const pool = chordPool(c);
      if (Math.random() < 0.5 + 0.3 * d) {
        arpI += arpDir;
        if (arpI >= pool.length - 1) {
          arpI = pool.length - 1;
          arpDir = -1;
        }
        if (arpI <= 0) {
          arpI = 0;
          arpDir = 1;
        }
        if (Math.random() < 0.2) arpI = Math.floor(Math.random() * pool.length);
        inst.glass(mtof(pool[arpI]), t, 0.07 * params.melody * (s % 4 === 0 ? 1 : 0.6 + Math.random() * 0.3), d, true);
      }
      step++;
      nextT += stepDur;
    }
  }

  return {
    schedule: (d) => (params.style === 'future' ? scheduleFuture(d) : scheduleLofi(d)),
    reset() {
      nextT = 0;
      step = 0;
      arpI = 0;
      arpDir = 1;
    },
  };
}
