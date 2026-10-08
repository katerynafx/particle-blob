import * as THREE from 'three';

/** Sentinel "cursor is away" position (world units). */
const AWAY = 999;

/**
 * Cursor state: maps the screen position onto the z = 0 plane, smooths it, and tracks
 * how fast it moves (fast swipes push harder).
 */
export class Pointer {
  constructor(camera) {
    this.camera = camera;
    this.ray = new THREE.Raycaster();
    this.plane = new THREE.Plane(new THREE.Vector3(0, 0, 1), 0);
    this.ndc = new THREE.Vector2();
    this.hit = new THREE.Vector3();
    this.target = new THREE.Vector3(AWAY, AWAY, 0);
    this.smooth = new THREE.Vector3(AWAY, AWAY, 0);
    this.norm = { x: 0.5, y: 0.5 }; // 0..1 screen position, used for sound
    this.speed = 0;
  }

  get active() {
    return this.smooth.x < 900;
  }

  /** position in 0..1 screen coordinates */
  setNormalized(nx, ny) {
    this.norm.x = nx;
    this.norm.y = ny;
    this.ndc.set(nx * 2 - 1, -(ny * 2 - 1));
    this.ray.setFromCamera(this.ndc, this.camera);
    if (this.ray.ray.intersectPlane(this.plane, this.hit)) this.target.copy(this.hit);
  }

  /** position in client pixels */
  setClient(x, y) {
    this.setNormalized(x / innerWidth, y / innerHeight);
  }

  leave() {
    this.target.set(AWAY, AWAY, 0);
  }

  update(dt) {
    const { smooth, target } = this;
    const prevX = smooth.x,
      prevY = smooth.y;
    if (smooth.x > 900 || target.x > 900) smooth.copy(target);
    else smooth.lerp(target, 1 - Math.exp(-dt * 25));
    const sp = smooth.x > 900 || prevX > 900 ? 0 : Math.hypot(smooth.x - prevX, smooth.y - prevY) / Math.max(dt, 1e-4);
    this.speed += (sp - this.speed) * 0.2;
  }
}
