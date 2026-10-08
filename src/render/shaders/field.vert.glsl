uniform float uRadius;
attribute vec3 aPos;
attribute float aSize;
varying vec2 vQ;
void main(){
  vQ = position.xy * 2.0;                       // quad is -0.5..0.5 → -1..1
  vec4 mv = viewMatrix * vec4(aPos, 1.0);
  mv.xy += position.xy * 2.0 * uRadius * aSize; // billboard, size in world units
  gl_Position = projectionMatrix * mv;
}
