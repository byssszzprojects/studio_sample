uniform sampler2D uTexture;
uniform vec2 uMouse;
uniform float uHover;
uniform float uTime;
uniform float uVelocity;
uniform float uImgAspect;
uniform float uPlaneAspect;

varying vec2 vUv;

vec2 coverUv(vec2 uv) {
  vec2 s = vec2(1.0);
  if (uImgAspect > uPlaneAspect) {
    s.x = uPlaneAspect / uImgAspect;
  } else {
    s.y = uImgAspect / uPlaneAspect;
  }
  return (uv - 0.5) * s + 0.5;
}

void main() {
  float d = distance(vUv, uMouse);
  float ring = sin(d * 42.0 - uTime * 5.0);
  float falloff = smoothstep(0.55, 0.0, d);
  float ripple = ring * 0.018 * uHover * falloff;

  vec2 dir = normalize(vUv - uMouse + vec2(0.0001));
  vec2 uv = vUv + dir * ripple;

  vec2 texUv = coverUv(uv);
  float shift = (0.0012 + min(abs(uVelocity) * 0.00002, 0.004)) * uHover;

  vec3 col;
  col.r = texture2D(uTexture, texUv + vec2(shift, 0.0)).r;
  col.g = texture2D(uTexture, texUv).g;
  col.b = texture2D(uTexture, texUv - vec2(shift, 0.0)).b;

  gl_FragColor = vec4(col, 1.0);
}
