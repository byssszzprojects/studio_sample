import { useEffect, useRef } from 'react'
import { gsap } from '../lib/motion'

const INK = '#111319'
const PAPER = '#F3F2F0'
const OCTAGON = Math.PI / 4
const COS_HALF = Math.cos(Math.PI / 8)

const DEG = Math.PI / 180

let api = null

function diagonal() {
  return Math.hypot(window.innerWidth, window.innerHeight)
}

/** Set the iris instantly — radius in px, rotation in degrees. */
export function irisSet(radius, phi = 0) {
  api?.set(radius, phi)
}

/** Open the blades over `duration` seconds. */
export function irisOpen(duration = 1.2) {
  return api?.animate(diagonal() * 1.2, 45, duration, 'power3.inOut')
}

/** Close the blades over `duration` seconds. */
export function irisClose(duration = 1.2) {
  return api?.animate(0, 45, duration, 'power3.inOut')
}

/**
 * One fixed SVG overlay: a full-viewport ink rectangle with a regular octagon
 * cut out of it (evenodd), plus eight 1px seams from each vertex outwards so
 * the mask reads as eight blades. `r` is the octagon inradius, `phi` the
 * rotation. Nothing here is WebGL and nothing is blurred.
 */
export default function Iris() {
  const svgRef = useRef(null)
  const inkRef = useRef(null)
  const seamRef = useRef(null)
  const clipRef = useRef(null)
  const stateRef = useRef({ r: 0, phi: 0, open: false })
  const tweenRef = useRef(null)

  useEffect(() => {
    const svg = svgRef.current
    if (!svg) return undefined

    const draw = () => {
      const w = Math.max(window.innerWidth, 1)
      const h = Math.max(window.innerHeight, 1)
      const { r, phi } = stateRef.current
      const rot = phi * DEG
      const cx = w / 2
      const cy = h / 2
      const vertexRadius = r / COS_HALF
      const reach = Math.hypot(w, h) * 1.6

      svg.setAttribute('viewBox', `0 0 ${w} ${h}`)

      let hole = ''
      let seams = ''
      for (let i = 0; i < 8; i += 1) {
        const a = rot + i * OCTAGON
        const vx = cx + vertexRadius * Math.cos(a)
        const vy = cy + vertexRadius * Math.sin(a)
        hole += `${i === 0 ? 'M' : 'L'}${vx.toFixed(2)} ${vy.toFixed(2)}`
        seams += `M${vx.toFixed(2)} ${vy.toFixed(2)}L${(cx + Math.cos(a) * reach).toFixed(2)} ${(
          cy +
          Math.sin(a) * reach
        ).toFixed(2)}`
      }

      const d = `M0 0H${w}V${h}H0Z${hole}Z`
      inkRef.current?.setAttribute('d', d)
      clipRef.current?.setAttribute('d', d)
      seamRef.current?.setAttribute('d', seams)
    }

    const onResize = () => {
      if (stateRef.current.open) stateRef.current.r = diagonal() * 1.2
      draw()
    }

    api = {
      set(r, phi) {
        tweenRef.current?.kill()
        stateRef.current.r = r
        stateRef.current.phi = phi
        stateRef.current.open = r > diagonal() * 1.05
        draw()
      },
      animate(r, phi, duration, ease) {
        tweenRef.current?.kill()
        stateRef.current.open = r > diagonal() * 1.05
        const from = { r: stateRef.current.r, phi: stateRef.current.phi }
        tweenRef.current = gsap.to(from, {
          r,
          phi,
          duration,
          ease,
          overwrite: true,
          onUpdate: () => {
            stateRef.current.r = from.r
            stateRef.current.phi = from.phi
            draw()
          },
        })
        return tweenRef.current
      },
    }

    draw()

    /* Reduced motion skips the preloader, so the blades start open. */
    if (document.documentElement.dataset.ready === 'true') {
      stateRef.current.r = diagonal() * 1.2
      stateRef.current.phi = 45
      stateRef.current.open = true
      draw()
    }

    window.addEventListener('resize', onResize)
    return () => {
      window.removeEventListener('resize', onResize)
      tweenRef.current?.kill()
      api = null
    }
  }, [])

  return (
    <svg ref={svgRef} className="iris-overlay" aria-hidden="true" focusable="false">
      <defs>
        <clipPath id="iris-ink-clip">
          <path ref={clipRef} />
        </clipPath>
      </defs>
      <path ref={inkRef} fill={INK} fillRule="evenodd" />
      <g clipPath="url(#iris-ink-clip)">
        <path
          ref={seamRef}
          fill="none"
          stroke={PAPER}
          strokeOpacity="0.35"
          strokeWidth="1"
          shapeRendering="crispEdges"
        />
      </g>
    </svg>
  )
}
