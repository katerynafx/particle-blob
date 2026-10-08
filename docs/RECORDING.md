# Recording videos

Open the app with `?record=1` (add `&nocursor` to hide the drawn cursor). The real-time loop is off and the panel is hidden; a script drives the page.

```js
// once per sub-step; nx, ny are 0..1 screen coordinates (null = cursor away)
window.__tick(dt, nx, ny, click, (logIt = true));
```

- Call `__tick` several times per video frame for smoother physics, passing `logIt = true` only on the last sub-step so the audio log has one entry per video frame.
- Capture the canvas after each frame (e.g. with Playwright/Puppeteer screenshots).
- When done, `await window.__renderAudio(fps)` renders the soundtrack offline from the logged frames and returns a base64 16-bit stereo WAV (the length is the frame count / fps plus 1.5 s of reverb tail).
- Mux frames and WAV with ffmpeg.

Same page, same seeded `Math.random`, same `__tick` calls → same pixels and the same audio.
