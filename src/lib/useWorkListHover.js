import { useCallback, useEffect, useRef, useState } from 'react'
import { useLocation } from 'react-router-dom'
import { useSmoothScroll } from '../context/SmoothScrollProvider'
import { useIsTouch } from './useMediaQuery'
import { pointer, subscribePointer } from './pointer'
import { fadePreview, previewElement, previewFading } from './previewFade'

const ROW_ATTR = 'data-work-row'
const ROW_SELECTOR = `[${ROW_ATTR}]`
const WATCHDOG_MS = 400

/**
 * Drives the hover preview for a list of work rows.
 *
 * The preview follows the row that is really under the pointer, not the row
 * that happened to fire mouseenter: smooth scrolling slides rows beneath a
 * still pointer without any mouseleave, so every scroll frame re-runs
 * elementFromPoint instead of trusting the last hover event.
 */
export function useWorkListHover(listRef) {
  const { lenis } = useSmoothScroll()
  const { pathname } = useLocation()
  const touch = useIsTouch()
  const [activeId, setActiveId] = useState(null)
  const activeRef = useRef(null)
  const shownAt = useRef(0)
  const frame = useRef(0)
  const idleTimer = useRef(0)
  const scrolling = useRef(false)

  const hide = useCallback(() => {
    if (activeRef.current === null) return
    /* Fade on this tick, not on React's next commit. */
    fadePreview(previewElement(), false)
    activeRef.current = null
    setActiveId(null)
  }, [])

  const show = useCallback((id) => {
    if (!id || id === activeRef.current) return
    activeRef.current = id
    shownAt.current = performance.now()
    setActiveId(id)
  }, [])

  /* The single source of truth: which row is under the pointer right now. */
  const updateHover = useCallback(() => {
    frame.current = 0

    /* A row that slides under the pointer mid-scroll is not a hover: wait for
       the page to come to rest before trusting elementFromPoint. */
    if (scrolling.current) {
      hide()
      return
    }

    if (touch) {
      hide()
      return
    }

    const list = listRef.current
    if (!list || !pointer.seen) {
      hide()
      return
    }

    const rect = list.getBoundingClientRect()
    /* Out of reach: past the list's bottom edge (footer, wordmark, back home)
       or anywhere off the list box entirely. */
    if (rect.bottom <= 0 || rect.top >= window.innerHeight) {
      hide()
      return
    }
    if (pointer.y < rect.top || pointer.y >= rect.bottom) {
      hide()
      return
    }
    if (pointer.x < rect.left || pointer.x > rect.right) {
      hide()
      return
    }

    const under = document.elementFromPoint(pointer.x, pointer.y)
    const row = under?.closest?.(ROW_SELECTOR)
    if (!row || !list.contains(row)) {
      hide()
      return
    }
    show(row.getAttribute(ROW_ATTR))
  }, [hide, listRef, show, touch])

  const schedule = useCallback(() => {
    if (frame.current) return
    frame.current = window.requestAnimationFrame(updateHover)
  }, [updateHover])

  /* While the page is moving the pointer is not really resting on a row:
     hide at once, then let the row under it take over when scrolling stops.
     The re-check waits for the fade to finish, otherwise a short scroll would
     catch the preview half-faded and drag it back to full opacity. */
  const onScroll = useCallback(() => {
    scrolling.current = true
    hide()
    window.clearTimeout(idleTimer.current)
    const settle = () => {
      idleTimer.current = 0
      if (previewFading()) {
        idleTimer.current = window.setTimeout(settle, 60)
        return
      }
      scrolling.current = false
      schedule()
    }
    idleTimer.current = window.setTimeout(settle, 140)
  }, [hide, schedule])

  useEffect(
    () => () => {
      if (frame.current) window.cancelAnimationFrame(frame.current)
      window.clearTimeout(idleTimer.current)
    },
    []
  )

  /* Pointer movement re-checks immediately… */
  useEffect(() => subscribePointer(schedule), [schedule])

  /* …and scrolling re-checks too, however it happened: Lenis, wheel, keys or
     a scrollbar drag. */
  useEffect(() => {
    window.addEventListener('scroll', onScroll, { passive: true })
    /* The wheel fires before the first scroll frame: hide without waiting for
       Lenis to start moving. */
    window.addEventListener('wheel', onScroll, { passive: true })
    return () => {
      window.removeEventListener('scroll', onScroll)
      window.removeEventListener('wheel', onScroll)
    }
  }, [onScroll])

  useEffect(() => {
    if (!lenis) return undefined
    lenis.on('scroll', onScroll)
    return () => lenis.off('scroll', onScroll)
  }, [lenis, onScroll])

  /* Hide whenever the pointer is no longer reliably over the list. */
  useEffect(() => {
    const onKey = (event) => {
      if (event.key === 'Escape') hide()
    }
    const onVisibility = () => {
      if (document.visibilityState !== 'visible') hide()
    }

    document.addEventListener('mouseleave', hide)
    document.documentElement.addEventListener('pointerleave', hide)
    window.addEventListener('blur', hide)
    window.addEventListener('keydown', onKey)
    document.addEventListener('visibilitychange', onVisibility)

    return () => {
      document.removeEventListener('mouseleave', hide)
      document.documentElement.removeEventListener('pointerleave', hide)
      window.removeEventListener('blur', hide)
      window.removeEventListener('keydown', onKey)
      document.removeEventListener('visibilitychange', onVisibility)
    }
  }, [hide])

  /* Route change: the old list is gone. */
  useEffect(() => {
    hide()
  }, [pathname, hide])

  /* The preview must never hang over the footer: hide as soon as the list is
     less than 10% visible. */
  useEffect(() => {
    const list = listRef.current
    if (!list || typeof IntersectionObserver === 'undefined') return undefined

    const io = new IntersectionObserver(
      (entries) => {
        const entry = entries[entries.length - 1]
        if (!entry) return
        if (entry.intersectionRatio < 0.1) hide()
        else schedule()
      },
      { threshold: [0, 0.05, 0.1, 0.25, 0.5, 0.75, 1] }
    )
    io.observe(list)
    return () => io.disconnect()
  }, [hide, listRef, schedule])

  /* Watchdog: a preview that has been up for a while with nothing under the
     pointer is a stuck state — clear it. */
  useEffect(() => {
    if (activeId === null) return undefined
    const id = window.setInterval(() => {
      if (performance.now() - shownAt.current < WATCHDOG_MS) return
      schedule()
    }, 120)
    return () => window.clearInterval(id)
  }, [activeId, schedule])

  return { activeId, hide }
}
