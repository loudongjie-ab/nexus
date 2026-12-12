import { useGSAP } from '@gsap/react'
import { useRef } from 'react'
import { clamp } from '../lib/math'
import { gsap } from '../lib/gsap'
import { useSite, useUI } from '../lib/i18n'
import { intro, useAppStore } from '../store/app'
import { PITCH_LIMIT, heroDrag } from '../three/world/shared'

/**
 * Development only (`?still`): skips the opening sequence so scenes can be
 * inspected without waiting. Vite strips this from production builds.
 */
const DEV_STILL = import.meta.env.DEV && typeof window !== 'undefined' && window.location.search.includes('still')

/**
 * The hero's DOM layer. The headline itself stands inside the 3D scene
 * (see TitlePlane); this section carries the supporting text and the drag
 * surface that lets visitors turn the installation.
 */
export function Hero() {
  const ref = useRef<HTMLElement>(null)
  const gesture = useRef<{ id: number; x: number; y: number } | null>(null)
  const phase = useAppStore((s) => s.phase)
  const reduced = useAppStore((s) => s.reduced)
  const setPhase = useAppStore((s) => s.setPhase)
  const site = useSite()
  const ui = useUI()
  // The headline normally stands inside the WebGL scene. When that scene is
  // missing, the page would lose its title, so it is set here instead.
  const worldLive = useAppStore((s) => s.webgl && !s.worldFailed)

  // One timeline drives the DOM and, through `intro`, the WebGL world.
  useGSAP(
    () => {
      if (phase !== 'intro') return
      if (reduced || DEV_STILL) {
        Object.assign(intro, { particles: 1, sphere: 1, title: 1 })
        setPhase('ready')
        return
      }
      const hidden = { autoAlpha: 0, y: 26, filter: 'blur(12px)' }
      const shown = { autoAlpha: 1, y: 0, filter: 'blur(0px)', duration: 1.5, ease: 'expo.out' }
      gsap
        .timeline({ onComplete: () => setPhase('ready') })
        .to(intro, { particles: 1, duration: 2.1, ease: 'power2.inOut' }, 0)
        .to(intro, { sphere: 1, duration: 2.4, ease: 'power3.inOut' }, 0.1)
        .to(intro, { title: 1, duration: 1.8, ease: 'expo.inOut' }, 0.9)
        .fromTo('[data-hero="left"]', hidden, shown, 1.5)
        .fromTo('[data-hero="right"]', hidden, { ...shown, duration: 1.6 }, 1.65)
    },
    { dependencies: [phase, reduced], scope: ref },
  )

  // Once the opening has finished, the supporting text dissolves as the hero scrolls away.
  // Created only then, so it records the fully revealed state as its start.
  useGSAP(
    () => {
      if (phase !== 'ready') return
      gsap.to('[data-hero]', {
        autoAlpha: 0,
        // Reduced motion: the text fades in place instead of drifting up.
        y: reduced ? 0 : -60,
        ease: 'none',
        immediateRender: false,
        scrollTrigger: { trigger: ref.current, start: 'top top', end: '42% top', scrub: true },
      })
    },
    { dependencies: [phase, reduced], scope: ref },
  )

  const onPointerDown = (e: React.PointerEvent<HTMLElement>) => {
    if (e.pointerType === 'mouse' && e.button !== 0) return
    gesture.current = { id: e.pointerId, x: e.clientX, y: e.clientY }
    heroDrag.active = true
    heroDrag.vx = 0
    heroDrag.vy = 0
    e.currentTarget.setPointerCapture(e.pointerId)
  }
  const onPointerMove = (e: React.PointerEvent<HTMLElement>) => {
    const g = gesture.current
    if (!g || g.id !== e.pointerId) return
    const dx = e.clientX - g.x
    const dy = e.clientY - g.y
    g.x = e.clientX
    g.y = e.clientY
    const k = 0.0062
    heroDrag.y += dx * k
    heroDrag.x = clamp(heroDrag.x + dy * k, -PITCH_LIMIT, PITCH_LIMIT)
    heroDrag.vy = dx * k
    heroDrag.vx = dy * k
  }
  const onPointerEnd = (e: React.PointerEvent<HTMLElement>) => {
    if (gesture.current?.id !== e.pointerId) return
    gesture.current = null
    heroDrag.active = false
  }

  return (
    <section
      id="home"
      ref={ref}
      data-cursor={ui.hero.drag}
      aria-label={ui.hero.aria}
      className="gutter relative z-[2] flex h-svh min-h-[620px] select-none flex-col justify-end pb-7 md:pb-10"
      style={{ touchAction: 'pan-y' }}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerEnd}
      onPointerCancel={onPointerEnd}
    >
      <h1 className="sr-only">
        {site.name} — {site.tagline} {site.subtitle}
      </h1>

      {!worldLive && (
        <p
          aria-hidden
          className="pointer-events-none absolute inset-x-0 top-[30%] -translate-y-1/2 text-center font-display font-medium leading-none tracking-[0.07em] text-ink/90 md:top-[34%]"
          style={{ fontSize: 'min(25.3vw, 38.9vh)' }}
        >
          {site.name}
        </p>
      )}

      <div className="flex flex-col gap-7 md:flex-row md:items-end md:justify-between">
        <div data-hero="left" className="max-w-[34ch]">
          <p className="font-display text-[11px] leading-[2] tracking-[0.28em] text-mist md:text-xs">
            {ui.hero.intro.map((line, i) => (
              <span key={line}>
                {i > 0 && <br />}
                {line}
              </span>
            ))}
          </p>
          <p className="eyebrow mt-7 text-chrome">{site.cornerLeft}</p>
        </div>

        <div data-hero="right" className="md:text-right">
          <p className="font-display text-[clamp(1.05rem,2.1vw,1.65rem)] tracking-[0.3em] text-chrome">
            {site.tagline}
          </p>
          <p className="eyebrow mt-7 inline-flex items-center gap-4 md:flex-row-reverse">
            <span className="scroll-line" aria-hidden />
            {site.scrollHint}
          </p>
        </div>
      </div>
    </section>
  )
}
