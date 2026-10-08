varying vec2 vUv;
uniform sampler2D uField, uBack;
uniform vec2 uRes;
uniform float uAspect, uImgAspect, uBackdrop, uThreshold, uRefraction, uDisp, uBevel, uFineLod,
              uDome, uDomeLod, uTintAmt, uSpec, uMetal, uReflect, uFresnel, uStripes, uSkew, uSoft, uPhase;
uniform vec3 uBgColor, uTint, uEnvDark, uEnvLight;

vec2 coverUV(vec2 uv){
  vec2 s = uAspect > uImgAspect ? vec2(1.0, uImgAspect / uAspect) : vec2(uAspect / uImgAspect, 1.0);
  return (uv - 0.5) * s + 0.5;
}
vec3 backAt(vec2 uv){
  return uBackdrop > 0.5 ? texture2D(uBack, coverUV(uv)).rgb : uBgColor;
}

// compressed field → "height"; compression keeps the blob interior from saturating the gradient
float H(vec2 uv, float lod){
  float f = textureLod(uField, uv, lod).r;
  return 1.0 - exp(-f * 0.6);
}
vec2 grad(vec2 uv, float lod){
  vec2 st = exp2(lod) / uRes;
  float gx = H(uv + vec2(st.x, 0.0), lod) - H(uv - vec2(st.x, 0.0), lod);
  float gy = H(uv + vec2(0.0, st.y), lod) - H(uv - vec2(0.0, st.y), lod);
  return vec2(gx, gy) * 0.5;
}

vec3 envColor(vec3 r){
  float a = r.y * uStripes + r.x * uSkew + uPhase;
  float s = sin(a * 6.28318);
  float v = smoothstep(-uSoft, uSoft, s);
  vec3 c = mix(uEnvDark, uEnvLight, v);
  c += uEnvLight * smoothstep(0.7, 1.0, r.y) * 0.9;     // top softbox
  return c;
}

void main(){
  float f = textureLod(uField, vUv, 0.5).r;
  float w = fwidth(f) * 0.75 + 1e-4;
  float mask = smoothstep(uThreshold - w, uThreshold + w, f);

  vec3 bg = backAt(vUv);
  if (mask <= 0.0) { gl_FragColor = vec4(bg, 1.0);
    #include <colorspace_fragment>
    return; }

  // surface normal: edge bevel from a fine lod + a broad dome from a coarse lod
  vec2 g = grad(vUv, uFineLod) * uBevel + grad(vUv, uDomeLod) * uDome;
  vec3 n = normalize(vec3(-g * 6.0, 1.0));

  // refraction with chromatic dispersion
  vec2 o = n.xy * uRefraction;
  vec3 refr;
  refr.r = backAt(vUv - o * (1.0 - uDisp)).r;
  refr.g = backAt(vUv - o).g;
  refr.b = backAt(vUv - o * (1.0 + uDisp)).b;
  refr *= mix(vec3(1.0), uTint, uTintAmt);

  // reflection of the striped studio
  vec3 refl = envColor(reflect(vec3(0.0, 0.0, -1.0), n)) * mix(vec3(1.0), uTint, uTintAmt);
  float F = pow(1.0 - clamp(n.z, 0.0, 1.0), uFresnel);
  vec3 col = mix(refr, refl, clamp(uMetal + F * uReflect, 0.0, 1.0));

  // specular glints
  vec3 V = vec3(0.0, 0.0, 1.0);
  vec3 H1 = normalize(normalize(vec3(-0.4, 0.6, 0.7)) + V);
  vec3 H2 = normalize(normalize(vec3(0.6, -0.3, 0.6)) + V);
  col += (pow(max(dot(n, H1), 0.0), 140.0) + 0.5 * pow(max(dot(n, H2), 0.0), 100.0)) * uSpec;

  gl_FragColor = vec4(mix(bg, col, mask), 1.0);
  #include <colorspace_fragment>
}
