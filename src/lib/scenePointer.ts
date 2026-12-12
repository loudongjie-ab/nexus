import { useCallback, useRef } from 'react'

/**
 * Pointer state local to one scene, in its own UV space (0..1, y up).
 * Updated by DOM handlers, read by the render loop: no React re-renders.
 */
export type ScenePointer = {
  x: number
  y: number
  /** True while the cursor is inside the scene. */
  inside: boolean
  /** Set once the scene has scrolled into view; drives the reveal. */
  revealed: boolean
  /** Accumulated orbit from dragging, in radians. */
  orbitX: number
  orbitY: number
  dragging: boolean
}

export type ScenePointerHandle = {
  pointer: ScenePointer
  handlers: {
    onPointerMove: (e: React.PointerEvent<HTMLDivElement>) => void
    onPointerEnter: () => void
    onPointerLeave: () => void
    onPointerDown: (e: React.PointerEvent<HTMLDivElement>) => void
    onPointerUp: (e: React.PointerEvent<HTMLDivElement>) => void
  }
}

export function useScenePointer(orbit = true): ScenePointerHandle {
  const pointer = useRef<ScenePointer>({
    x: 0.5,
    y: 0.5,
    inside: false,
    revealed: false,
    orbitX: 0,
    orbitY: 0,
    dragging: false,
  }).current
  const last = useRef<{ id: number; x: number; y: number } | null>(null)

  const onPointerMove = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      const rect = e.currentTarget.getBoundingClientRect()
      pointer.x = (e.clientX - rect.left) / Math.max(1, rect.width)
      pointer.y = 1 - (e.clientY - rect.top) / Math.max(1, rect.height)
      const l = last.current
      if (l && l.id === e.pointerId) {
        pointer.orbitY += (e.clientX - l.x) * 0.008
        pointer.orbitX += (e.clientY - l.y) * 0.008
        l.x = e.clientX
        l.y = e.clientY
      }
    },
    [pointer],
  )
  const onPointerEnter = useCallback(() => {
    pointer.inside = true
  }, [pointer])
  const onPointerLeave = useCallback(() => {
    pointer.inside = false
  }, [pointer])
  const onPointerDown = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      if (!orbit || (e.pointerType === 'mouse' && e.button !== 0)) return
      last.current = { id: e.pointerId, x: e.clientX, y: e.clientY }
      pointer.dragging = true
      e.currentTarget.setPointerCapture(e.pointerId)
    },
    [orbit, pointer],
  )
  const onPointerUp = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      if (last.current?.id !== e.pointerId) return
      last.current = null
      pointer.dragging = false
    },
    [pointer],
  )

  return { pointer, handlers: { onPointerMove, onPointerEnter, onPointerLeave, onPointerDown, onPointerUp } }
}
