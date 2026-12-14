/**
 * One passive pointermove listener for the whole app.
 *
 * Several components need the last pointer position (cursor preview, hover
 * lists, WebGL). Registering one listener here keeps that number at one and
 * gives the hover lists a place to subscribe so they can re-check what is
 * really under the pointer after a scroll.
 */
export const pointer = { x: 0, y: 0, seen: false }

const listeners = new Set()
let bound = false

export function subscribePointer(fn) {
  if (typeof window === 'undefined') return () => {}

  if (!bound) {
    bound = true
    window.addEventListener(
      'pointermove',
      (event) => {
        pointer.x = event.clientX
        pointer.y = event.clientY
        pointer.seen = true
        listeners.forEach((listener) => listener(event))
      },
      { passive: true }
    )
  }

  listeners.add(fn)
  return () => listeners.delete(fn)
}
