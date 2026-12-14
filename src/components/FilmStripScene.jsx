import { Suspense, useEffect, useMemo, useRef } from 'react'
import { Canvas, useFrame, useLoader, useThree } from '@react-three/fiber'
import { DoubleSide, LinearFilter, SRGBColorSpace, TextureLoader } from 'three'
import { filmFrames } from '../data/projects'
import { imageUrl } from '../lib/images'
import { scrollState } from '../lib/scrollState'
import { site } from '../data/site'
import { createFrameTexture } from '../webgl/frameTexture'
import vert from '../shaders/filmStrip.vert.glsl?raw'
import frag from '../shaders/filmStrip.frag.glsl?raw'

const FRAME_W = 1.55
const FRAME_H = 1.15
const GAP = 0.18
const clamp = (v, min, max) => Math.min(Math.max(v, min), max)

function FilmFrame({ data, x, filmState }) {
  const loaded = useLoader(TextureLoader, imageUrl(data.id, 900, 78))
  const matRef = useRef(null)

  const photo = useMemo(() => {
    const t = loaded.clone()
    t.colorSpace = SRGBColorSpace
    t.minFilter = LinearFilter
    t.magFilter = LinearFilter
    t.generateMipmaps = false
    t.needsUpdate = true
    return t
  }, [loaded])

  const overlay = useMemo(() => createFrameTexture(data.number), [data.number])

  useEffect(
    () => () => {
      photo.dispose()
      overlay.dispose()
    },
    [overlay, photo]
  )

  const uniforms = useMemo(
    () => ({
      uPhoto: { value: photo },
      uOverlay: { value: overlay },
      uTime: { value: 0 },
      uOpacity: { value: 1 },
      uPhotoAspect: { value: 1.5 },
      uPlaneAspect: { value: FRAME_W / FRAME_H },
      uX: { value: x },
      uOffset: { value: 0 },
      uBend: { value: 0.22 },
      uVelocity: { value: 0 },
    }),
    [overlay, photo, x]
  )

  useEffect(() => {
    if (loaded.image?.width) {
      uniforms.uPhotoAspect.value = loaded.image.width / loaded.image.height
    }
  }, [loaded, uniforms])

  useFrame((state) => {
    const mat = matRef.current
    if (!mat) return
    const s = filmState.current
    mat.uniforms.uTime.value = state.clock.elapsedTime
    mat.uniforms.uOffset.value = s.offset
    mat.uniforms.uBend.value = s.bend
    mat.uniforms.uVelocity.value = scrollState.velocity
  })

  return (
    <mesh position={[x, 0, 0]}>
      <planeGeometry args={[FRAME_W, FRAME_H, 20, 20]} />
      <shaderMaterial
        ref={matRef}
        vertexShader={vert}
        fragmentShader={frag}
        uniforms={uniforms}
        side={DoubleSide}
        transparent
        toneMapped={false}
      />
    </mesh>
  )
}

function Strip({ filmState }) {
  useFrame((state, delta) => {
    const s = filmState.current
    s.time += delta
    s.velocityOffset += scrollState.velocity * delta * 0.0012
    s.velocityOffset *= 0.965
    s.target = s.drag + Math.sin(s.time * 0.12) * 1.1 + clamp(s.velocityOffset, -1.6, 1.6)
    s.offset += (s.target - s.offset) * Math.min(1, delta * 3.4)
    const targetBend = 0.22 + Math.min(Math.abs(scrollState.velocity) * 0.006, 0.42)
    s.bend += (targetBend - s.bend) * Math.min(1, delta * 3)
  }, -1)

  return (
    <group rotation={[0.03, -0.04, -0.02]} scale={[1, 1.12, 1]}>
      {filmFrames.map((frame, i) => (
        <Suspense key={frame.number} fallback={null}>
          <FilmFrame
            data={frame}
            x={(i - (filmFrames.length - 1) / 2) * (FRAME_W + GAP)}
            filmState={filmState}
          />
        </Suspense>
      ))}
    </group>
  )
}

function DragRig({ filmState, children }) {
  const { gl } = useThree()

  useEffect(() => {
    const el = gl.domElement
    const start = { x: 0, drag: 0 }
    let dragging = false

    el.style.cursor = 'grab'
    el.style.touchAction = 'pan-y'

    const onDown = (e) => {
      dragging = true
      start.x = e.clientX
      start.drag = filmState.current.drag
      el.style.cursor = 'grabbing'
      el.setPointerCapture?.(e.pointerId)
    }

    const onMove = (e) => {
      if (!dragging) return
      const dx = ((e.clientX - start.x) / Math.max(window.innerWidth, 1)) * 6
      filmState.current.drag = clamp(start.drag + dx, -2.8, 2.8)
    }

    const onUp = () => {
      dragging = false
      el.style.cursor = 'grab'
    }

    el.addEventListener('pointerdown', onDown)
    el.addEventListener('pointermove', onMove)
    el.addEventListener('pointerup', onUp)
    el.addEventListener('pointercancel', onUp)

    return () => {
      el.removeEventListener('pointerdown', onDown)
      el.removeEventListener('pointermove', onMove)
      el.removeEventListener('pointerup', onUp)
      el.removeEventListener('pointercancel', onUp)
    }
  }, [filmState, gl])

  return children
}

export default function FilmStripScene({ active = true }) {
  const filmState = useRef({
    offset: 0,
    target: 0,
    drag: 0,
    bend: 0.22,
    time: 0,
    velocityOffset: 0,
  })

  return (
    <Canvas
      frameloop={active ? 'always' : 'never'}
      camera={{ position: [0, 0.15, 8], fov: 38 }}
      dpr={[1, 2]}
      gl={{ antialias: true, alpha: true, powerPreference: 'high-performance' }}
      style={{ background: 'transparent' }}
    >
      <DragRig filmState={filmState}>
        <Strip filmState={filmState} />
      </DragRig>
    </Canvas>
  )
}

function Sprockets() {
  return (
    <div className="flex justify-between gap-1 px-1">
      {Array.from({ length: 14 }).map((_, i) => (
        <span key={i} className="h-2 w-2.5 bg-paper/80" />
      ))}
    </div>
  )
}

export function FilmFallback() {
  return (
    <div
      data-film-fallback
      className="flex h-full items-center overflow-x-auto no-scrollbar px-5 pb-10 pt-24 sm:px-8"
    >
      <div className="flex gap-2">
        {filmFrames.map((frame) => (
          <div key={frame.number} className="w-[300px] shrink-0 bg-[#09090b] px-2 py-2 sm:w-[360px]">
            <Sprockets />
            <div className="my-1 flex items-center justify-between px-1 font-mono text-[8px] uppercase tracking-[0.12em] text-paper/45">
              <span>{site.name}</span>
              <span>{frame.number}</span>
            </div>
            <img
              src={imageUrl(frame.id, 700)}
              alt={frame.alt}
              loading="lazy"
              className="h-[190px] w-full object-cover grayscale sm:h-[230px]"
            />
            <div className="mt-1 flex items-center justify-between px-1 font-mono text-[8px] uppercase tracking-[0.12em] text-paper/45">
              <span>35MM</span>
              <span>{frame.number}</span>
            </div>
            <Sprockets />
          </div>
        ))}
      </div>
    </div>
  )
}
