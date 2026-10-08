varying vec2 vQ;
void main(){
  float r2 = dot(vQ, vQ);
  if (r2 > 1.0) discard;
  float w = 1.0 - r2;
  w = w * w * w;                                // smooth, compact falloff
  gl_FragColor = vec4(w, 0.0, 0.0, 1.0);
}
