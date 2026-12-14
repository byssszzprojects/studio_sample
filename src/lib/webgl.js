import { useEffect, useState } from 'react'

/**
 * Force the static image fallbacks by setting this to `false`, or by visiting
 * the site with `?webgl=off`. Both are documented in the README.
 */
export const WEBGL_OVERRIDE = null

let cached = null

function forcedOff() {
  if (WEBGL_OVERRIDE === false) return true
  if (typeof window === 'undefined') return false
  try {
    return new URLSearchParams(window.location.search).get('webgl') === 'off'
  } catch {
    return false
  }
}

export function hasWebGL() {
  if (forcedOff()) return false
  if (cached !== null) return cached
  if (typeof window === 'undefined') return false
  try {
    const canvas = document.createElement('canvas')
    cached = Boolean(
      window.WebGLRenderingContext &&
        (canvas.getContext('webgl2') || canvas.getContext('webgl') || canvas.getContext('experimental-webgl'))
    )
  } catch {
    cached = false
  }
  return cached
}

export function isLowPower() {
  if (typeof navigator === 'undefined') return false
  const cores = navigator.hardwareConcurrency || 8
  const memory = navigator.deviceMemory || 8
  return cores <= 4 || memory <= 4
}

export function useWebGLEnabled() {
  const [enabled, setEnabled] = useState(() => {
    if (typeof window === 'undefined') return false
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    return hasWebGL() && !reduced && !isLowPower()
  })

  useEffect(() => {
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    setEnabled(hasWebGL() && !reduced && !isLowPower())
  }, [])

  return enabled
}
