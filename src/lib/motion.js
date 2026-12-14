import { gsap } from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { CustomEase } from 'gsap/CustomEase'
import { Draggable } from 'gsap/Draggable'

gsap.registerPlugin(ScrollTrigger, CustomEase, Draggable)

let editorialEase = 'power2.inOut'
try {
  CustomEase.create('editorial', 'M0,0 C0.65,0 0.35,1 1,1')
  editorialEase = 'editorial'
} catch {
  // Older GSAP builds without CustomEase still get a close approximation.
}

export const EASE = editorialEase
export const EASE_CSS = 'cubic-bezier(0.65, 0, 0.35, 1)'
export const EASE_ARRAY = [0.65, 0, 0.35, 1]

export { gsap, ScrollTrigger, Draggable }
