/**
 * Single source of truth for the pointer. Written by one window listener,
 * read by the cursor, the DOM effects and every 3D scene each frame.
 * Keeping it outside React avoids a re-render per mouse move.
 */
export const pointer = {
  /** Normalised device coordinates, -1..1, y pointing up. */
  x: 0,
  y: 0,
  /** Client pixels. */
  px: -1000,
  py: -1000,
  /** Smoothed velocity in pixels per frame, for inertia. */
  vx: 0,
  vy: 0,
  /** False until the first real move (touch devices and idle starts). */
  active: false,
  down: false,
  touch: false,
}

let started = false

export function startPointerTracking() {
  if (started) return () => {}
  started = true

  let lastT = 0
  const move = (e: PointerEvent) => {
    const w = window.innerWidth || 1
    const h = window.innerHeight || 1
    const now = performance.now()
    const dt = Math.max(8, now - lastT)
    lastT = now
    if (pointer.active) {
      // Pixels per 16.7ms frame, lightly smoothed.
      pointer.vx = pointer.vx * 0.7 + (((e.clientX - pointer.px) * 16.7) / dt) * 0.3
      pointer.vy = pointer.vy * 0.7 + (((e.clientY - pointer.py) * 16.7) / dt) * 0.3
    }
    pointer.px = e.clientX
    pointer.py = e.clientY
    pointer.x = (e.clientX / w) * 2 - 1
    pointer.y = -((e.clientY / h) * 2 - 1)
    pointer.active = true
    pointer.touch = e.pointerType === 'touch'
  }
  const down = (e: PointerEvent) => {
    pointer.down = true
    pointer.touch = e.pointerType === 'touch'
  }
  const up = () => {
    pointer.down = false
  }
  const leave = () => {
    pointer.vx = 0
    pointer.vy = 0
  }

  window.addEventListener('pointermove', move, { passive: true })
  window.addEventListener('pointerdown', down, { passive: true })
  window.addEventListener('pointerup', up, { passive: true })
  window.addEventListener('pointercancel', up, { passive: true })
  document.documentElement.addEventListener('mouseleave', leave)
  return () => {
    started = false
    window.removeEventListener('pointermove', move)
    window.removeEventListener('pointerdown', down)
    window.removeEventListener('pointerup', up)
    window.removeEventListener('pointercancel', up)
    document.documentElement.removeEventListener('mouseleave', leave)
  }
}
