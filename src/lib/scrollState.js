// A tiny shared state bridge so WebGL scenes can read Lenis velocity
// without re-rendering the React tree on every scroll frame.
export const scrollState = {
  velocity: 0,
  progress: 0,
  scroll: 0,
  direction: 1,
}

export function setScrollState(next = {}) {
  if (typeof next.velocity === 'number') scrollState.velocity = next.velocity
  if (typeof next.progress === 'number') scrollState.progress = next.progress
  if (typeof next.scroll === 'number') scrollState.scroll = next.scroll
  if (typeof next.direction === 'number') scrollState.direction = next.direction
}

export function normalisedVelocity(max = 80) {
  return Math.min(Math.abs(scrollState.velocity) / max, 1)
}
