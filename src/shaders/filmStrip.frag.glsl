uniform sampler2D uPhoto;
uniform sampler2D uOverlay;
uniform float uTime;
uniform float uOpacity;
uniform float uPhotoAspect;
uniform float uPlaneAspect;

varying vec2 vUv;

vec2 coverUv(vec2 uv) {
  vec2 s = vec2(1.0);
  if (uPhotoAspect > uPlaneAspect) {
    s.x = uPlaneAspect / uPhotoAspect;
  } else {
    s.y = uPhotoAspect / uPlaneAspect;
  }
  return (uv - 0.5) * s + 0.5;
}

void main() {
  vec4 photo = texture2D(uPhoto, coverUv(vUv));
  float g = dot(photo.rgb, vec3(0.299, 0.587, 0.114));
  g = clamp(pow(g, 1.08) * 1.04, 0.0, 1.0);

  float grain = fract(sin(dot(vUv * vec2(941.0, 713.0) + uTime * 0.2, vec2(12.9898, 78.233))) * 43758.5453);
  g += (grain - 0.5) * 0.055;

  vec4 overlay = texture2D(uOverlay, vUv);
  vec3 col = mix(vec3(g), overlay.rgb, overlay.a);

  gl_FragColor = vec4(col, uOpacity);
}
