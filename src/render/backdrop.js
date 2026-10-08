import * as THREE from 'three';
import { drawBackdrop } from './backdrop-layout.js';

/**
 * The image the glass bends: a generated layout drawn on a canvas at the window's
 * aspect ratio, or an image the user uploads. `onTexture(texture, aspect)` is called
 * whenever the active texture changes.
 */
export class Backdrop {
  constructor(onTexture) {
    this.onTexture = onTexture;
    this.canvas = document.createElement('canvas');
    this.canvas.width = 2048;
    this.canvas.height = 1152;
    this.texture = this.#makeTexture();
    this.drawn = false;
    this.custom = false;
  }

  #makeTexture() {
    const t = new THREE.CanvasTexture(this.canvas);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 8;
    return t;
  }

  get aspect() {
    return this.canvas.width / this.canvas.height;
  }

  redraw(background) {
    drawBackdrop(this.canvas, background);
    this.texture.needsUpdate = true;
  }

  /** resize the canvas to the window, rebuild its texture, redraw */
  resize(background) {
    const k = Math.min(devicePixelRatio, 2);
    const w = Math.round(Math.min(innerWidth * k, 3200));
    const h = Math.round(innerHeight * k);
    if (this.drawn && this.canvas.width === w && this.canvas.height === h) return;
    this.drawn = true;
    this.canvas.width = w;
    this.canvas.height = h;
    const old = this.texture;
    this.texture = this.#makeTexture();
    this.redraw(background);
    if (!this.custom) this.onTexture(this.texture, this.aspect);
    old.dispose();
  }

  #disposeCustom(current) {
    if (current !== this.texture) current.dispose();
  }

  /** use an uploaded image file as the backdrop */
  setImage(file, current) {
    const img = new Image();
    img.onload = () => {
      const tex = new THREE.Texture(img);
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.anisotropy = 8;
      tex.needsUpdate = true;
      this.#disposeCustom(current());
      this.onTexture(tex, img.width / img.height);
      this.custom = true;
    };
    img.src = URL.createObjectURL(file);
  }

  /** go back to the generated layout */
  reset(background, current) {
    this.#disposeCustom(current());
    this.onTexture(this.texture, this.aspect);
    this.custom = false;
    this.redraw(background);
  }
}
