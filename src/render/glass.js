import * as THREE from 'three';
import vertexShader from './shaders/glass.vert.glsl?raw';
import fragmentShader from './shaders/glass.frag.glsl?raw';

// shader uniform → settings key
const SCALARS = {
  uThreshold: 'gooey',
  uRefraction: 'refraction',
  uDisp: 'dispersion',
  uBevel: 'bevel',
  uFineLod: 'edgeSoftness',
  uDome: 'dome',
  uDomeLod: 'volumeSize',
  uTintAmt: 'tintStrength',
  uSpec: 'specular',
  uMetal: 'metal',
  uReflect: 'reflection',
  uFresnel: 'fresnel',
  uStripes: 'stripes',
  uSkew: 'stripeSkew',
  uSoft: 'stripeSoft',
};
const COLORS = {
  uBgColor: 'background',
  uTint: 'tint',
  uEnvDark: 'envDark',
  uEnvLight: 'envLight',
};

/**
 * Pass 2: a fullscreen shader thresholds the field into a liquid silhouette,
 * derives normals from its gradient and shades it as glass / chrome.
 */
export function createGlass(params, fieldTexture) {
  const uniforms = {
    uField: { value: fieldTexture },
    uBack: { value: null },
    uRes: { value: new THREE.Vector2(1, 1) },
    uAspect: { value: 1 },
    uImgAspect: { value: 1 },
    uBackdrop: { value: 1 },
    uPhase: { value: 0 },
  };
  for (const u in SCALARS) uniforms[u] = { value: params[SCALARS[u]] };
  for (const u in COLORS) uniforms[u] = { value: new THREE.Color(params[COLORS[u]]) };

  const material = new THREE.ShaderMaterial({
    uniforms,
    depthTest: false,
    depthWrite: false,
    vertexShader,
    fragmentShader,
  });

  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), material);
  quad.frustumCulled = false;
  const scene = new THREE.Scene();
  scene.add(quad);
  const camera = new THREE.Camera();

  return {
    uniforms,
    setSize(w, h, aspect) {
      uniforms.uRes.value.set(w, h);
      uniforms.uAspect.value = aspect;
    },
    setBackdrop(texture, aspect) {
      uniforms.uBack.value = texture;
      uniforms.uImgAspect.value = aspect;
    },
    /** copy the current settings into the shader (call once per frame) */
    sync(p, dt) {
      uniforms.uBackdrop.value = p.backdrop ? 1 : 0;
      for (const u in SCALARS) uniforms[u].value = p[SCALARS[u]];
      for (const u in COLORS) uniforms[u].value.set(p[COLORS[u]]);
      uniforms.uPhase.value += p.stripeSpeed * dt;
    },
    render(renderer) {
      renderer.render(scene, camera);
    },
  };
}
