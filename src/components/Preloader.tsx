import { useGSAP } from '@gsap/react'
import { useEffect, useRef, useState } from 'react'
import { gsap } from '../lib/gsap'
import { useSite, useUI } from '../lib/i18n'
import { useAppStore } from '../store/app'

/**
 * Black screen → counting digits → the world takes over.
 * Progress is real: fonts, the first rendered frame, and a short minimum so
 * the digits never flash by.
 */
export function Preloader() {
  const phase = useAppStore((s) => s.phase)
  const reduced = useAppStore((s) => s.reduced)
  const [gone, setGone] = useState(false)
  const site = useSite()
  const ui = useUI()
  const root = useRef<HTMLDivElement>(null)
  const digits = useRef<HTMLSpanElement>(null)
  const rule = useRef<HTMLDivElement>(null)
  const stage = useRef<HTMLSpanElement>(null)

  useEffect(() => {
    if (phase !== 'loading') return
    let raf = 0
    let shown = 0
    let fontsReady = false
    const stages = ui.loader.stages
    const started = performance.now()
    const deadline = started + 8000
    const fontsDone = () => {
      fontsReady = true
    }
    document.fonts.ready.then(fontsDone, fontsDone)

    const paint = (value: number) => {
      if (digits.current) digits.current.textContent = String(Math.round(value * 100)).padStart(3, '0')
      if (rule.current) rule.current.style.transform = `scaleX(${value})`
      if (stage.current) stage.current.textContent = stages[Math.min(3, Math.floor(value * 4))]
    }

    const tick = () => {
      const now = performance.now()
      const worldReady = useAppStore.getState().worldReady
      const minimum = Math.min(1, (now - started) / 1400) * 0.2
      const still = import.meta.env.DEV && window.location.search.includes('still')
      // Reduced motion: nothing counts up. The sheet leaves as soon as the page is ready.
      if (reduced) {
        if ((fontsReady && worldReady) || now > deadline || still) {
          paint(1)
          useAppStore.getState().setPhase('intro')
          return
        }
        raf = requestAnimationFrame(tick)
        return
      }
      const target = Math.max(minimum + (fontsReady ? 0.4 : 0) + (worldReady ? 0.4 : 0), now > deadline || still ? 1 : 0)
      shown += (target - shown) * (target >= 1 ? 0.14 : 0.07)
      if (target >= 1 && shown > 0.995) {
        paint(1)
        useAppStore.getState().setPhase('intro')
        return
      }
      paint(Math.min(0.99, shown))
      raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [phase, reduced])

  // Exit: the digits lift away and the whole sheet dissolves into the scene.
  useGSAP(
    () => {
      if (phase !== 'intro') return
      if (reduced) {
        setGone(true)
        return
      }
      gsap
        .timeline({ onComplete: () => setGone(true) })
        .to(digits.current, { yPercent: -110, duration: 1, ease: 'expo.inOut' }, 0)
        .to('[data-loader="fade"]', { autoAlpha: 0, y: -12, duration: 0.7, ease: 'power2.in', stagger: 0.04 }, 0)
        .to(rule.current, { opacity: 0, duration: 0.8, ease: 'power2.in' }, 0)
        .to(root.current, { autoAlpha: 0, duration: 0.9, ease: 'power2.inOut' }, 0.35)
    },
    { dependencies: [phase, reduced] },
  )

  if (gone) return null

  return (
    <div ref={root} className="fixed inset-0 z-[100] bg-void" role="status">
      <span className="sr-only">{ui.loader.aria}</span>
      <div data-loader="fade" className="gutter absolute inset-x-0 top-0 flex items-start justify-between pt-7 md:pt-9">
        <span className="font-display text-xs tracking-[0.42em] text-ink">{site.name}</span>
        <span className="eyebrow">{ui.loader.studio}</span>
      </div>

      <div className="absolute left-1/2 top-1/2 w-[min(72vw,34rem)] -translate-x-1/2 -translate-y-1/2">
        <div className="overflow-hidden">
          <span
            ref={digits}
            className="block text-center font-display text-[clamp(4.5rem,15vw,10.5rem)] font-light leading-none tracking-[0.04em] text-ink tnum"
          >
            000
          </span>
        </div>
        <div className="mt-6 h-px w-full bg-ink/12">
          <div ref={rule} className="h-px w-full origin-left bg-chrome" style={{ transform: 'scaleX(0)' }} />
        </div>
        <div data-loader="fade" className="mt-5 flex items-center justify-between">
          <span ref={stage} className="eyebrow text-chrome">
            {ui.loader.stages[0]}
          </span>
          <span className="eyebrow">{site.tagline}</span>
        </div>
      </div>

      <div data-loader="fade" className="gutter absolute inset-x-0 bottom-0 flex items-end justify-between pb-7 md:pb-9">
        <span className="eyebrow">{site.cornerLeft}</span>
        <span className="eyebrow">{ui.loader.bottom}</span>
      </div>
    </div>
  )
}
