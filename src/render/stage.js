import * as THREE from 'three';

/** Renderer + camera, and the camera framing for the current window shape. */
export function createStage() {
  const renderer = new THREE.WebGLRenderer({ antialias: false });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.setSize(innerWidth, innerHeight);
  renderer.setClearColor(0x000000, 0);
  document.body.appendChild(renderer.domElement);

  const camera = new THREE.PerspectiveCamera(45, innerWidth / innerHeight, 0.1, 100);
  camera.position.set(0, 0, 5);

  /** fit camera + canvas to the window; returns the aspect ratio */
  function fit() {
    camera.aspect = innerWidth / innerHeight;
    camera.position.z = camera.aspect < 1 ? (5 / camera.aspect) * 0.9 : 5;
    camera.updateProjectionMatrix();
    renderer.setSize(innerWidth, innerHeight);
    return camera.aspect;
  }

  return { renderer, camera, fit };
}
