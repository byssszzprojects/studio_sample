/**
 * The preview's visibility is animated outside React so a hide can start on
 * the same tick as the scroll or pointer event that caused it. React state
 * only decides *which* project is shown; the fade never waits for a commit.
 *
 * The fade is a CSS transition rather than a scripted tween: opacity and
 * clip-path then run on the compositor and keep their timing even while the
 * main thread is busy (for example decoding the next preview image).
 */
const DURATION = 250

let generation = 0
let fading = false
const timers = new WeakMap()
const targets = new WeakMap()
const endHandlers = new WeakMap()

export function previewElement() {
  if (typeof document === 'undefined') return null
  return document.querySelector('[data-cursor-preview]')
}

/* True from the moment a hide starts until it lands, however long the frames
   take. Callers use it instead of guessing a duration in milliseconds. */
export function previewFading() {
  return fading
}

function transitionFor(duration) {
  if (duration === 0) return 'none'
  return `opacity ${duration}ms cubic-bezier(0.45, 0, 0.55, 1), clip-path ${duration}ms cubic-bezier(0.45, 0, 0.55, 1)`
}

export function fadePreview(el, show, reduced = false) {
  if (!el) return
  /* A second hide (the list controller and then React's effect) must not
     restart, and so lengthen, a fade that is already heading that way. */
  if (targets.get(el) === show) return
  targets.set(el, show)

  generation += 1
  const gen = generation
  const duration = reduced ? 0 : DURATION

  const pending = timers.get(el)
  if (pending) {
    window.clearTimeout(pending)
    timers.delete(el)
  }
  const staleEnd = endHandlers.get(el)
  if (staleEnd) {
    el.removeEventListener('transitionend', staleEnd)
    endHandlers.delete(el)
  }

  el.style.transition = transitionFor(duration)

  if (show) {
    fading = false
    el.style.visibility = 'visible'
    el.style.opacity = '1'
    el.style.clipPath = 'inset(0% 0% 0%)'
    return
  }

  el.style.opacity = '0'
  el.style.clipPath = 'inset(0% 0% 100%)'

  if (duration === 0) {
    fading = false
    el.style.visibility = 'hidden'
    return
  }

  fading = true

  /* Stop being painted the moment the fade lands, not on a timer that may run
     late: transitionend fires on the opacity transition's own frame. */
  const finish = () => {
    const timer = timers.get(el)
    if (timer) {
      window.clearTimeout(timer)
      timers.delete(el)
    }
    fading = false
    el.style.transition = 'none'
    el.style.opacity = '0'
    el.style.clipPath = 'inset(0% 0% 100%)'
    el.style.visibility = 'hidden'
  }

  const onEnd = (event) => {
    if (event.target !== el || event.propertyName !== 'opacity') return
    el.removeEventListener('transitionend', onEnd)
    endHandlers.delete(el)
    if (gen !== generation) return
    finish()
  }
  el.addEventListener('transitionend', onEnd)
  endHandlers.set(el, onEnd)

  /* Safety net: if the element was never painted (hidden tab, no frames) no
     transitionend arrives, so land the hide anyway. */
  const timer = window.setTimeout(() => {
    el.removeEventListener('transitionend', onEnd)
    endHandlers.delete(el)
    if (gen !== generation) return
    finish()
  }, duration + 200)
  timers.set(el, timer)
}

