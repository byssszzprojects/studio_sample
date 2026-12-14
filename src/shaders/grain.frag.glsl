precision highp float;

uniform vec2 uRes;
uniform float uTime;

float hash(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}

void main() {
  vec2 uv = gl_FragCoord.xy / uRes;
  float n = hash(uv * uRes + fract(uTime) * 137.0);
  gl_FragColor = vec4(vec3(n), 1.0);
}
