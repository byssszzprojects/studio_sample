import { useEffect } from 'react'
import { useLocation } from 'react-router-dom'
import { ScrollTrigger } from '../lib/motion'
import { useSmoothScroll } from '../context/SmoothScrollProvider'

export default function ScrollManager() {
  const { pathname, hash } = useLocation()
  const { lenis } = useSmoothScroll()

  useEffect(() => {
    let raf
    const delay = hash ? 420 : 80

    const timer = window.setTimeout(() => {
      if (hash) {
        const target = document.querySelector(hash)
        if (target) {
          if (lenis) lenis.scrollTo(target, { offset: -72, immediate: false })
          else target.scrollIntoView({ behavior: 'smooth', block: 'start' })
          return
        }
      }
      window.scrollTo(0, 0)
      if (lenis) lenis.scrollTo(0, { immediate: true })
      ScrollTrigger.refresh()
    }, delay)

    const refreshTimer = window.setTimeout(() => {
      raf = requestAnimationFrame(() => ScrollTrigger.refresh())
    }, 750)

    return () => {
      clearTimeout(timer)
      clearTimeout(refreshTimer)
      cancelAnimationFrame(raf)
    }
  }, [hash, lenis, pathname])

  useEffect(() => {
    const onLoad = () => ScrollTrigger.refresh()
    window.addEventListener('load', onLoad)
    return () => window.removeEventListener('load', onLoad)
  }, [])

  return null
}
