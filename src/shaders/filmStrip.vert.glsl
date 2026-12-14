uniform float uX;
uniform float uOffset;
uniform float uBend;
uniform float uTime;
uniform float uVelocity;

varying vec2 vUv;

void main() {
  vUv = uv;
  vec3 p = position;

  float wx = p.x + uX + uOffset;
  float bend = uBend;

  p.y += sin(wx * 0.55 + uTime * 0.18) * bend;
  p.z += cos(wx * 0.40 + uTime * 0.12) * bend * 0.70;
  p.y += sin(wx * 0.22 - uTime * 0.07) * bend * 0.30;
  p.x += sin(wx * 0.30) * bend * 0.08;

  gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
}
