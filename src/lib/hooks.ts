import { useEffect, useRef, useState } from 'react'

/**
 * Two-stage viewport awareness for heavy canvases.
 * `near`   → inside a generous margin: mount the canvas (allocate the context).
 * `visible`→ actually on screen: run the render loop.
 */
export function useViewportPresence<T extends Element>(margin = '120% 0px') {
  const ref = useRef<T | null>(null)
  const [near, setNear] = useState(false)
  const [visible, setVisible] = useState(false)

  useEffect(() => {
    const el = ref.current
    if (!el) return
    if (typeof IntersectionObserver === 'undefined') {
      setNear(true)
      setVisible(true)
      return
    }
    const nearObserver = new IntersectionObserver(([entry]) => setNear(entry.isIntersecting), {
      rootMargin: margin,
    })
    const visibleObserver = new IntersectionObserver(([entry]) => setVisible(entry.isIntersecting), {
      rootMargin: '0px',
    })
    nearObserver.observe(el)
    visibleObserver.observe(el)
    return () => {
      nearObserver.disconnect()
      visibleObserver.disconnect()
    }
  }, [margin])

  return { ref, near, visible }
}
