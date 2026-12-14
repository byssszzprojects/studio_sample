import { useEffect } from 'react'
import { useLocation } from 'react-router-dom'

/**
 * Development-only content marks.
 *
 * Draws a yellow TODO chip over any element whose text still contains a
 * "[TODO: ...]" placeholder, and a SAMPLE chip on anything marked
 * `data-sample="true"`. It is an overlay: it never edits the text or the
 * layout, and it is not compiled into a production build.
 */
const CHIP = {
  position: 'fixed',
  zIndex: 10000,
  pointerEvents: 'none',
  font: '600 9px/1 ui-monospace, SFMono-Regular, Menlo, monospace',
  letterSpacing: '0.08em',
  padding: '3px 5px',
  borderRadius: '2px',
  whiteSpace: 'nowrap',
}

export default function ContentMarks() {
  const { pathname } = useLocation()

  useEffect(() => {
    if (!import.meta.env.DEV || typeof document === 'undefined') return undefined

    const layer = document.createElement('div')
    layer.setAttribute('data-content-marks', 'aria-hidden')
    layer.style.cssText = 'position:fixed;inset:0;pointer-events:none;z-index:10000'
    document.body.appendChild(layer)

    let frame = 0
    let timer = 0

    const chip = (rect, label, color) => {
      const el = document.createElement('span')
      el.textContent = label
      Object.assign(el.style, CHIP, {
        background: color,
        color: '#111',
        left: `${Math.max(4, rect.left + 2)}px`,
        top: `${Math.max(4, rect.top + 2)}px`,
        display: 'block',
        position: 'absolute',
      })
      layer.appendChild(el)
    }

    const draw = () => {
      frame = 0
      layer.textContent = ''
      if (!document.body) return

      const todoAnchors = new Set()
      const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT, {
        acceptNode(node) {
          if (!node.nodeValue || !node.nodeValue.includes('[TODO:')) return NodeFilter.FILTER_REJECT
          if (node.parentElement?.closest('[data-content-marks]')) return NodeFilter.FILTER_REJECT
          return NodeFilter.FILTER_ACCEPT
        },
      })
      let count = 0
      let node = walker.nextNode()
      while (node && count < 120) {
        const el = node.parentElement
        if (el && !todoAnchors.has(el)) {
          todoAnchors.add(el)
          const rect = el.getBoundingClientRect()
          if (rect.bottom > 0 && rect.top < window.innerHeight) chip(rect, 'TODO', '#ffd83d')
          count += 1
        }
        node = walker.nextNode()
      }

      document.querySelectorAll('[data-sample="true"]').forEach((el, i) => {
        if (i > 40) return
        const rect = el.getBoundingClientRect()
        if (rect.bottom < 0 || rect.top > window.innerHeight) return
        chip(rect, 'SAMPLE', '#ffd83d')
      })
    }

    const schedule = () => {
      if (frame) return
      frame = requestAnimationFrame(draw)
    }
    const debounced = () => {
      window.clearTimeout(timer)
      timer = window.setTimeout(schedule, 120)
    }

    schedule()
    window.addEventListener('scroll', schedule, { passive: true })
    window.addEventListener('resize', debounced)
    const observer = new MutationObserver(debounced)
    observer.observe(document.body, { childList: true, subtree: true, characterData: true })

    return () => {
      window.removeEventListener('scroll', schedule)
      window.removeEventListener('resize', debounced)
      observer.disconnect()
      if (frame) cancelAnimationFrame(frame)
      window.clearTimeout(timer)
      layer.remove()
    }
  }, [pathname])

  return null
}
