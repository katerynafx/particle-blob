import { createRecordCursor } from './cursor.js';
import { encodeWav, toBase64 } from './wav.js';

/**
 * `?record=1`: no real-time loop. An external script (see docs/RECORDING.md) drives frames
 * deterministically through `window.__tick`, then asks for the soundtrack with `__renderAudio`.
 */
export function installRecordMode(app, search) {
  const { pointer, audio, state } = app;
  const showCursor = new URLSearchParams(search).has('nocursor') ? null : createRecordCursor();

  app.gui.hide();
  app.soundButton.style.display = 'none';
  window.__log = [];

  // one visual step; logIt=true on the last sub-step of a video frame so the audio sees one entry per frame
  window.__tick = (dt, nx, ny, click, logIt = true) => {
    if (nx == null) pointer.leave();
    else pointer.setNormalized(nx, ny);
    if (click) state.burst = 1;
    showCursor?.(nx, ny, dt, click);
    app.tick(dt);
    if (logIt) {
      window.__log.push({
        disturb: state.disturb,
        speed: pointer.speed,
        active: pointer.active,
        x: pointer.norm.x,
        y: pointer.norm.y,
        click: !!click,
      });
    }
  };

  // render the soundtrack offline from the logged frames; returns a base64 16-bit stereo WAV
  window.__renderAudio = async (fps) => {
    const rate = 44100,
      log = window.__log;
    const oc = new OfflineAudioContext(2, Math.ceil(rate * (log.length / fps + 1.5)), rate); // +1.5s for the reverb tail
    audio.attach(oc);
    const frame = (i) => {
      if (i >= log.length) return;
      oc.suspend(i / fps).then(() => {
        const st = log[i];
        audio.update(st);
        if (st.click) audio.splash();
        frame(i + 1);
        oc.resume();
      });
    };
    frame(0);
    const buf = await oc.startRendering();
    return toBase64(encodeWav(buf.getChannelData(0), buf.getChannelData(1), rate));
  };
}
