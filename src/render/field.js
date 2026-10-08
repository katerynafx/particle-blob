import * as THREE from 'three';
import vertexShader from './shaders/field.vert.glsl?raw';
import fragmentShader from './shaders/field.frag.glsl?raw';

/**
 * Pass 1: every particle is drawn as a soft disc, additively, into an offscreen
 * half-float texture. Where discs overlap the field adds up, so neighbours fuse.
 */
export function createField(params) {
  const target = new THREE.WebGLRenderTarget(4, 4, {
    type: THREE.HalfFloatType,
    format: THREE.RGBAFormat,
    generateMipmaps: true,
    minFilter: THREE.LinearMipmapLinearFilter,
    magFilter: THREE.LinearFilter,
    depthBuffer: false,
  });

  const material = new THREE.ShaderMaterial({
    transparent: true,
    depthTest: false,
    depthWrite: false,
    blending: THREE.CustomBlending,
    blendEquation: THREE.AddEquation,
    blendSrc: THREE.OneFactor,
    blendDst: THREE.OneFactor,
    uniforms: { uRadius: { value: params.particleSize } },
    vertexShader,
    fragmentShader,
  });

  const mesh = new THREE.Mesh(new THREE.BufferGeometry(), material);
  mesh.frustumCulled = false;
  const scene = new THREE.Scene();
  scene.add(mesh);

  return {
    texture: target.texture,
    mesh,
    setSize(w, h) {
      target.setSize(w, h);
    },
    setGeometry(geometry) {
      mesh.geometry.dispose();
      mesh.geometry = geometry;
    },
    sync(p) {
      material.uniforms.uRadius.value = p.particleSize;
    },
    render(renderer, camera) {
      renderer.setRenderTarget(target);
      renderer.clear();
      renderer.render(scene, camera);
      renderer.setRenderTarget(null);
    },
  };
}
