import { Suspense, useEffect, useMemo } from 'react'
import { Canvas, useFrame, useLoader, useThree } from '@react-three/fiber'
import { SRGBColorSpace, TextureLoader, LinearFilter } from 'three'
import SmartImage from './SmartImage'
import { imageUrl, ratioClasses } from '../lib/images'
import { scrollState } from '../lib/scrollState'
import { useWebGLEnabled } from '../lib/webgl'
import vert from '../shaders/glitch.vert.glsl?raw'
import frag from '../shaders/glitch.frag.glsl?raw'

function GlitchPlane({ url }) {
  const loaded = useLoader(TextureLoader, url)
  const { viewport, size } = useThree()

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
      uTime: { value: 0 },
      uAmount: { value: 0.0015 },
      uVelocity: { value: 0 },
      uImgAspect: { value: 0.75 },
      uPlaneAspect: { value: 0.75 },
    }),
    [texture]
  )

  useEffect(() => {
    if (loaded.image?.width) {
      uniforms.uImgAspect.value = loaded.image.width / loaded.image.height
    }
  }, [loaded, uniforms])

  useFrame((state, delta) => {
    uniforms.uTime.value = state.clock.elapsedTime
    uniforms.uVelocity.value = scrollState.velocity
    const spike = Math.min(Math.abs(scrollState.velocity) / 55, 1)
    const target = 0.0012 + spike * 0.006
    uniforms.uAmount.value += (target - uniforms.uAmount.value) * Math.min(1, delta * 4)
    uniforms.uPlaneAspect.value = size.width / Math.max(size.height, 1)
  })

  return (
    <mesh scale={[viewport.width, viewport.height, 1]}>
      <planeGeometry args={[1, 1]} />
      <shaderMaterial vertexShader={vert} fragmentShader={frag} uniforms={uniforms} />
    </mesh>
  )
}

/** Cover image with a subtle scroll-velocity RGB split. */
export default function GlitchImage({ id, alt, ratio = '3/4', className = '', sizes }) {
  const webgl = useWebGLEnabled()

  return (
    <div className={`relative overflow-hidden bg-fill ${ratioClasses[ratio]} ${className}`}>
      <SmartImage
        id={id}
        alt={alt}
        ratio={ratio}
        className="!absolute inset-0 h-full w-full"
        cursor={false}
        sizes={sizes || '(min-width: 768px) 50vw, 100vw'}
      />
      {webgl && (
        <div className="absolute inset-0" data-cursor="view">
          <Canvas
            orthographic
            camera={{ position: [0, 0, 2], zoom: 1 }}
            dpr={[1, 2]}
            gl={{ antialias: false, alpha: true, powerPreference: 'high-performance' }}
            style={{ background: 'transparent' }}
          >
            <Suspense fallback={null}>
              <GlitchPlane key={id} url={imageUrl(id, 1200)} />
            </Suspense>
          </Canvas>
        </div>
      )}
    </div>
  )
}
