uniform sampler2D uTexture;
uniform float uTime;
uniform float uAmount;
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
  vec2 uv = vUv;
  float amount = uAmount + min(abs(uVelocity) * 0.0006, 0.012);

  float sliceSeed = fract(sin(floor(uv.y * 22.0) * 12.9898 + floor(uTime * 6.0)) * 43758.5453);
  float slice = step(0.965, sliceSeed);
  uv.x += slice * (fract(sin(floor(uTime * 10.0)) * 437.0) - 0.5) * 0.02 * uAmount;

  float band = fract(sin(floor(uv.y * 18.0) + floor(uTime * 8.0)) * 43758.5453);
  float shift = amount * (0.35 + 0.65 * step(0.5, band));

  vec2 texUv = coverUv(uv);
  vec3 col;
  col.r = texture2D(uTexture, texUv + vec2(shift, 0.0)).r;
  col.g = texture2D(uTexture, texUv).g;
  col.b = texture2D(uTexture, texUv - vec2(shift, 0.0)).b;

  gl_FragColor = vec4(col, 1.0);
}
