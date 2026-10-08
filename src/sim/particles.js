import * as THREE from 'three';
import { ImprovedNoise } from 'three/addons/math/ImprovedNoise.js';

const GOLDEN = Math.PI * (3 - Math.sqrt(5));

/**
 * CPU particle system. Each droplet is pulled by a spring toward a "home" position on a
 * slowly morphing noisy sphere, and shoved away by the cursor.
 */
export class Particles {
  constructor(params) {
    this.params = params;
    this.noise = new ImprovedNoise();
    this.count = 0;
    this.geometry = null;
    this._home = [0, 0, 0];
  }

  /** (re)allocate everything for `count` particles; returns the new instanced geometry */
  build(count) {
    const N = (this.count = count);
    this.pos = new Float32Array(N * 3);
    this.vel = new Float32Array(N * 3);
    this.dirs = new Float32Array(N * 3); // unit direction of each particle's home on the sphere
    this.rnd = new Float32Array(N);
    this.rnd2 = new Float32Array(N);
    this.kv = new Float32Array(N); // per-particle spring strength
    this.sizes = new Float32Array(N);
    const { pos, dirs, rnd, rnd2, kv } = this;

    for (let i = 0; i < N; i++) {
      const y = 1 - ((i + 0.5) / N) * 2;
      const r = Math.sqrt(1 - y * y);
      const a = GOLDEN * i;
      dirs[i * 3] = Math.cos(a) * r;
      dirs[i * 3 + 1] = y;
      dirs[i * 3 + 2] = Math.sin(a) * r;
      rnd[i] = Math.random();
      rnd2[i] = Math.random();
      kv[i] = 0.65 + Math.random() * 0.7; // each particle returns at its own pace
    }
    for (let i = 0; i < N; i++) {
      // start at home
      const h = this.homeOf(i, 0);
      pos[i * 3] = h[0];
      pos[i * 3 + 1] = h[1];
      pos[i * 3 + 2] = h[2];
    }
    this.#fillSizes();

    const quad = new THREE.PlaneGeometry(1, 1);
    const g = new THREE.InstancedBufferGeometry();
    g.index = quad.index;
    g.setAttribute('position', quad.getAttribute('position'));
    this.posAttr = new THREE.InstancedBufferAttribute(pos, 3);
    this.posAttr.setUsage(THREE.DynamicDrawUsage);
    g.setAttribute('aPos', this.posAttr);
    this.sizeAttr = new THREE.InstancedBufferAttribute(this.sizes, 1);
    g.setAttribute('aSize', this.sizeAttr);
    g.instanceCount = N;
    this.geometry = g;
    return g;
  }

  #fillSizes() {
    const { sizes, rnd, count } = this;
    for (let i = 0; i < count; i++) sizes[i] = 1 + (rnd[i] - 0.5) * 2 * this.params.sizeVariation;
  }

  applySizes() {
    this.#fillSizes();
    if (this.sizeAttr) this.sizeAttr.needsUpdate = true;
  }

  homeOf(i, t) {
    const { dirs, params, noise, _home } = this;
    const dx = dirs[i * 3],
      dy = dirs[i * 3 + 1],
      dz = dirs[i * 3 + 2];
    const f = params.lumpSize,
      s = params.morphSpeed;
    const n =
      noise.noise(dx * f + 0.5 + t * s, dy * f + 0.3, dz * f + 0.7 - t * s * 0.7) * params.lumpiness +
      noise.noise(dx * f * 2.4 + 0.2 - t * s * 1.6, dy * f * 2.4 + 5.2, dz * f * 2.4 + 0.9) * params.ripples;
    const r = params.radius + n;
    const a = t * params.spin,
      c = Math.cos(a),
      si = Math.sin(a);
    _home[0] = (dx * c + dz * si) * r;
    _home[1] = dy * r;
    _home[2] = (-dx * si + dz * c) * r;
    return _home;
  }

  /**
   * Advance one step.
   * @param {object} cursor  { active, x, y, speed } in world units
   * @param {number} burst   click-splash strength (0..1)
   * @returns {number} push level: how much of the blob the cursor is disturbing
   */
  simulate(dt, t, cursor, burst) {
    const { params, pos, vel, rnd, rnd2, kv, count: N } = this;
    const k = params.spring,
      damp = Math.exp(-params.damping * dt);
    const reach = params.reach,
      reach2 = reach * reach;
    const speedFactor = 0.35 + Math.min(cursor.speed / 3, 1.6) + burst * params.clickBurst * 2;
    const active = cursor.active;
    const mx = cursor.x,
      my = cursor.y;
    let pushSum = 0;

    for (let i = 0; i < N; i++) {
      const h = this.homeOf(i, t);
      const i3 = i * 3;
      const px = pos[i3],
        py = pos[i3 + 1],
        pz = pos[i3 + 2];
      let vx = vel[i3],
        vy = vel[i3 + 1],
        vz = vel[i3 + 2];

      const kk = k * kv[i];
      let ax = (h[0] - px) * kk,
        ay = (h[1] - py) * kk,
        az = (h[2] - pz) * kk;

      if (active) {
        const ddx = px - mx,
          ddy = py - my;
        const d2 = ddx * ddx + ddy * ddy;
        if (d2 < reach2) {
          const d = Math.sqrt(d2) + 1e-4;
          const q = 1 - d / reach;
          pushSum += q * q;
          const s = params.repel * q * q * speedFactor * (0.6 + 0.8 * rnd[i]);
          ax += (ddx / d) * s;
          ay += (ddy / d) * s;
          az += s * 0.35 * (rnd2[i] * 2 - 1); // some fly toward / away from camera
        }
      }

      vx = (vx + ax * dt) * damp;
      vy = (vy + ay * dt) * damp;
      vz = (vz + az * dt) * damp;
      pos[i3] = px + vx * dt;
      pos[i3 + 1] = py + vy * dt;
      pos[i3 + 2] = pz + vz * dt;
      vel[i3] = vx;
      vel[i3 + 1] = vy;
      vel[i3 + 2] = vz;
    }
    this.posAttr.needsUpdate = true;
    return pushSum / N;
  }
}
