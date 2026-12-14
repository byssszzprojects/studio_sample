import { Suspense, useEffect, useMemo } from 'react'
import { Canvas, useFrame, useLoader, useThree } from '@react-three/fiber'
import { SRGBColorSpace, TextureLoader, Vector2, LinearFilter } from 'three'
import SmartImage from './SmartImage'
import { imageUrl } from '../lib/images'
import { scrollState } from '../lib/scrollState'
import { useWebGLEnabled } from '../lib/webgl'
import vert from '../shaders/hover.vert.glsl?raw'
import frag from '../shaders/hover.frag.glsl?raw'

function DistortPlane({ url }) {
  const loaded = useLoader(TextureLoader, url)
  const { viewport, size, gl } = useThree()

  const texture = useMemo(() => {
    const t = loaded.clone()
    t.colorSpace = SRGBColorSpace
    t.minFilter = LinearFilter
    t.magFilter = LinearFilter
    t.generateMipmaps = false
    t.needsUpdate = true
    return t
  }, [loaded])

  useEffect(() => () => texture.dispose(), [texture])

  const uniforms = useMemo(
    () => ({
      uTexture: { value: texture },
      uMouse: { value: new Vector2(0.5, 0.5) },
      uHover: { value: 0 },
      uTime: { value: 0 },
      uVelocity: { value: 0 },
      uImgAspect: { value: 1.5 },
      uPlaneAspect: { value: 1.5 },
    }),
    [texture]
  )

  useEffect(() => {
    if (loaded.image?.width) {
      uniforms.uImgAspect.value = loaded.image.width / loaded.image.height
    }
  }, [loaded, uniforms])

  useEffect(() => {
    const el = gl.domElement
    const onMove = (e) => {
      const rect = el.getBoundingClientRect()
      if (!rect.width || !rect.height) return
      uniforms.uMouse.value.set(
        (e.clientX - rect.left) / rect.width,
        1 - (e.clientY - rect.top) / rect.height
      )
    }
    window.addEventListener('pointermove', onMove, { passive: true })
    return () => window.removeEventListener('pointermove', onMove)
  }, [gl, uniforms])

  useFrame((_, delta) => {
    uniforms.uTime.value += delta
    uniforms.uHover.value += (1 - uniforms.uHover.value) * Math.min(1, delta * 5)
    uniforms.uVelocity.value = scrollState.velocity
    uniforms.uPlaneAspect.value = size.width / Math.max(size.height, 1)
  })

  return (
    <mesh scale={[viewport.width, viewport.height, 1]}>
      <planeGeometry args={[1, 1, 32, 32]} />
      <shaderMaterial vertexShader={vert} fragmentShader={frag} uniforms={uniforms} />
    </mesh>
  )
}

export default function HoverPreview({ project, className = '' }) {
  const webgl = useWebGLEnabled()

  return (
    <div
      className={`relative overflow-hidden bg-inverse ${className}`}
      data-cursor="view"
      data-cursor-theme="inverse"
    >
      <SmartImage
        id={project.cover}
        alt={project.images?.[0]?.alt || project.caption}
        ratio="3/2"
        className="!absolute inset-0 h-full w-full"
        bgClass="bg-inverse"
        sizes="(min-width: 768px) 720px, 92vw"
        cursor={false}
      />
      {webgl && (
        <div className="absolute inset-0">
          <Canvas
            orthographic
            camera={{ position: [0, 0, 2], zoom: 1 }}
            dpr={[1, 2]}
            gl={{ antialias: false, alpha: true, powerPreference: 'high-performance' }}
            style={{ background: 'transparent' }}
          >
            <Suspense fallback={null}>
              <DistortPlane key={project.slug} url={imageUrl(project.cover, 1400)} />
            </Suspense>
          </Canvas>
        </div>
      )}
    </div>
  )
}
