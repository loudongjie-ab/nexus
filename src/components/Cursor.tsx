import { useEffect, useRef } from 'react'
import { clamp, damp } from '../lib/math'
import { pointer } from '../lib/pointer'
import { useAppStore } from '../store/app'

const INTERACTIVE = 'a, button, [role="button"], input, label, [data-cursor]'
const MAGNET_PULL = 0.28
const MAGNET_LIMIT = 10

/**
 * The site's cursor: an instant dot, a ring that trails it, and a wide soft
 * glow that trails further. Over links and buttons the ring grows; over
 * anything marked `data-cursor="…"` it turns into a disc naming the gesture
 * ("DRAG", "CLOSE", …). Elements marked `data-magnetic` lean towards the cursor.
 *
 * One requestAnimationFrame loop drives all of it, and only on devices with a
 * fine pointer and no motion preference.
 */
export function Cursor() {
  const enabled = useAppStore((s) => s.finePointer && !s.reduced && s.phase !== 'loading')
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const el = ref.current
    const ring = el?.querySelector<HTMLElement>('.cursor__ring')
    const glow = el?.querySelector<HTMLElement>('.cursor__glow')
    const dot = el?.querySelector<HTMLElement>('.cursor__dot')
    const label = el?.querySelector<HTMLElement>('.cursor__label')
    if (!el || !ring || !glow || !dot || !label) return

    const root = document.documentElement
    root.classList.add('has-cursor')

    const ringPos = { x: pointer.px, y: pointer.py }
    const glowPos = { x: pointer.px, y: pointer.py }
    const magnet = { el: null as HTMLElement | null, x: 0, y: 0, tx: 0, ty: 0 }

    const releaseMagnet = () => {
      magnet.tx = magnet.ty = 0
    }

    const update = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse') return
      const target = e.target as Element | null
      const name = target?.closest?.('[data-cursor]')?.getAttribute('data-cursor') ?? ''
      const named = !!name && name !== 'link'
      el.classList.toggle('is-link', !!target?.closest?.(INTERACTIVE))
      el.classList.toggle('is-label', named)
      const text = named ? name : ''
      if (label.textContent !== text) label.textContent = text

      const found = (target?.closest?.('[data-magnetic]') as HTMLElement | null) ?? null
      if (found !== magnet.el) {
        if (magnet.el) magnet.el.style.translate = ''
        magnet.el = found
        magnet.x = magnet.y = 0
      }
      if (!found) {
        releaseMagnet()
      } else if (e.type === 'pointermove') {
        // lean towards the cursor by a little over a quarter of the distance
        const rect = found.getBoundingClientRect()
        magnet.tx = clamp((e.clientX - (rect.left + rect.width / 2)) * MAGNET_PULL, -MAGNET_LIMIT, MAGNET_LIMIT)
        magnet.ty = clamp((e.clientY - (rect.top + rect.height / 2)) * MAGNET_PULL, -MAGNET_LIMIT, MAGNET_LIMIT)
      }
    }

    const leave = () => {
      el.classList.add('is-hidden')
      releaseMagnet()
    }
    const enter = () => el.classList.remove('is-hidden')

    let raf = 0
    let last = performance.now()
    const loop = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000)
      last = now
      ringPos.x = damp(ringPos.x, pointer.px, 14, dt)
      ringPos.y = damp(ringPos.y, pointer.py, 14, dt)
      glowPos.x = damp(glowPos.x, pointer.px, 4.5, dt)
      glowPos.y = damp(glowPos.y, pointer.py, 4.5, dt)
      dot.style.transform = `translate3d(${pointer.px}px, ${pointer.py}px, 0)`
      ring.style.transform = `translate3d(${ringPos.x.toFixed(2)}px, ${ringPos.y.toFixed(2)}px, 0)`
      glow.style.transform = `translate3d(${glowPos.x.toFixed(2)}px, ${glowPos.y.toFixed(2)}px, 0)`

      if (magnet.el) {
        magnet.x = damp(magnet.x, magnet.tx, 11, dt)
        magnet.y = damp(magnet.y, magnet.ty, 11, dt)
        if (!magnet.tx && !magnet.ty && Math.abs(magnet.x) + Math.abs(magnet.y) < 0.05) {
          magnet.el.style.translate = ''
          magnet.el = null
        } else {
          magnet.el.style.translate = `${magnet.x.toFixed(2)}px ${magnet.y.toFixed(2)}px`
        }
      }
      raf = requestAnimationFrame(loop)
    }

    window.addEventListener('pointermove', update, { passive: true })
    document.addEventListener('pointerover', update, { passive: true })
    root.addEventListener('mouseleave', leave)
    root.addEventListener('mouseenter', enter)
    raf = requestAnimationFrame(loop)
    return () => {
      cancelAnimationFrame(raf)
      window.removeEventListener('pointermove', update)
      document.removeEventListener('pointerover', update)
      root.removeEventListener('mouseleave', leave)
      root.removeEventListener('mouseenter', enter)
      root.classList.remove('has-cursor')
      if (magnet.el) magnet.el.style.translate = ''
    }
  }, [enabled])

  if (!enabled) return null

  return (
    <div ref={ref} className="cursor" aria-hidden>
      <div className="cursor__glow" />
      <div className="cursor__ring">
        <span className="cursor__label" />
      </div>
      <div className="cursor__dot" />
    </div>
  )
}
