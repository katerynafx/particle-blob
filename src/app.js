import * as THREE from 'three';
import { loadSettings } from './config/settings.js';
import { createStage } from './render/stage.js';
import { createField } from './render/field.js';
import { createGlass } from './render/glass.js';
import { Backdrop } from './render/backdrop.js';
import { Particles } from './sim/particles.js';
import { Pointer } from './sim/pointer.js';
import { createAudio } from './audio/engine.js';
import { createPanel } from './ui/panel.js';

/** Wire the simulation, the two render passes, the sound and the settings panel together. */
export function createApp({ search = location.search } = {}) {
  const params = loadSettings({ search });
  document.body.style.background = params.background;

  const { renderer, camera, fit } = createStage();
  const field = createField(params);
  const glass = createGlass(params, field.texture);
  const backdrop = new Backdrop((texture, aspect) => glass.setBackdrop(texture, aspect));
  glass.setBackdrop(backdrop.texture, backdrop.aspect);

  const particles = new Particles(params);
  field.setGeometry(particles.build(params.count));
  const pointer = new Pointer(camera);
  const audio = createAudio(params);

  // mutable per-frame state shared with the recorder
  const state = { time: 0, burst: 0, disturb: 0 };

  function resize() {
    const aspect = fit();
    const pr = renderer.getPixelRatio();
    const w = Math.max(2, Math.round(innerWidth * pr * params.resolution));
    const h = Math.max(2, Math.round(innerHeight * pr * params.resolution));
    field.setSize(w, h);
    glass.setSize(w, h, aspect);
    backdrop.resize(params.background);
  }

  const panel = createPanel(params, {
    rebuild: (count) => field.setGeometry(particles.build(count)),
    applySizes: () => particles.applySizes(),
    resize,
    background(v) {
      document.body.style.background = v;
      if (!backdrop.custom) backdrop.redraw(v);
    },
    styleChanged(v) {
      params.tempo = panel.styleTempos[v];
      panel.controllers.tempo.updateDisplay();
      audio.reset();
    },
    uploadBackdrop() {
      const input = document.createElement('input');
      input.type = 'file';
      input.accept = 'image/*';
      input.onchange = () => {
        const file = input.files[0];
        if (file) backdrop.setImage(file, () => glass.uniforms.uBack.value);
      };
      input.click();
    },
    resetBackdrop: () => backdrop.reset(params.background, () => glass.uniforms.uBack.value),
  });

  // ── input ──
  function onMove(e) {
    if (e.target.closest?.('.lil-gui')) return;
    const p = e.touches ? e.touches[0] : e;
    pointer.setClient(p.clientX, p.clientY);
  }
  addEventListener('pointermove', onMove);
  addEventListener('pointerdown', (e) => {
    if (e.target.closest?.('.lil-gui, #sound')) return;
    onMove(e);
    state.burst = 1;
    audio.splash();
  });
  addEventListener('touchmove', onMove, { passive: true });
  document.addEventListener('pointerleave', () => pointer.leave());
  addEventListener('resize', resize);

  const soundButton = document.getElementById('sound');
  soundButton.addEventListener('click', () => {
    const on = audio.toggle();
    soundButton.textContent = on ? 'Sound on' : 'Sound off';
    soundButton.setAttribute('aria-pressed', on);
  });

  resize();

  function tick(dt) {
    state.time += dt;
    pointer.update(dt);

    const { smooth } = pointer;
    const pushLevel = particles.simulate(
      dt,
      state.time,
      { active: pointer.active, x: smooth.x, y: smooth.y, speed: pointer.speed },
      state.burst,
    );
    state.burst *= Math.exp(-dt * 6);
    const dTarget = Math.min(1, pushLevel / 0.22); // how much of the blob is being disturbed
    state.disturb += (dTarget - state.disturb) * (1 - Math.exp(-dt * (dTarget > state.disturb ? 12 : 1.2)));
    audio.update({
      disturb: state.disturb,
      speed: pointer.speed,
      active: pointer.active,
      x: pointer.norm.x,
      y: pointer.norm.y,
    });

    field.sync(params);
    glass.sync(params, dt);
    field.render(renderer, camera);
    glass.render(renderer);
  }

  return { params, state, pointer, audio, renderer, gui: panel.gui, soundButton, tick };
}

/** real-time loop; the frame step is capped so a background tab doesn't explode the simulation */
export function startLoop(app) {
  const clock = new THREE.Clock();
  app.renderer.setAnimationLoop(() => app.tick(Math.min(clock.getDelta(), 1 / 30)));
}
