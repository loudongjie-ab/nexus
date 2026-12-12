import { useEffect, useRef } from 'react'
import { MaskedWords, Reveal, Rule } from '../components/Reveal'
import { useSite, useUI } from '../lib/i18n'
import { gsap } from '../lib/gsap'
import { useAppStore } from '../store/app'

/** One hand-drawn trace per capability; each one draws itself in on scroll. */
const TRACES = [
  'M0 12C20 12 20 2 40 12S60 22 80 12 100 2 120 12',
  'M0 12H30L40 4 50 20 60 12H120',
  'M0 20Q30 20 40 12T80 12 120 4',
  'M0 12H12L18 6 24 18 30 12H42L48 4 54 20 60 12H120',
  'M0 16C24 16 24 8 48 8S72 16 96 8L120 8',
  'M0 12H20L28 12M36 12H56L64 2 72 22 80 12H120',
]
const TRACE_COLORS = ['#48c8ff', '#956bff', '#dce4ee', '#48c8ff', '#956bff', '#dce4ee']

/**
 * Fine dust drifting behind the section. A plain 2D canvas: too cheap to
 * justify a WebGL context, and it stops as soon as it leaves the screen.
 */
function Dust() {
  const ref = useRef<HTMLCanvasElement>(null)
  const reduced = useAppStore((s) => s.reduced)

  useEffect(() => {
    const canvas = ref.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    type Mote = { x: number; y: number; r: number; v: number; p: number; c: number }
    let motes: Mote[] = []
    let width = 0
    let height = 0
    let dpr = 1

    const seed = () => {
      const rect = canvas.getBoundingClientRect()
      width = rect.width
      height = rect.height
      dpr = Math.min(window.devicePixelRatio || 1, 2)
      canvas.width = Math.round(width * dpr)
      canvas.height = Math.round(height * dpr)
      const count = Math.min(170, Math.round((width * height) / 9000))
      motes = Array.from({ length: count }, () => ({
        x: Math.random() * width,
        y: Math.random() * height,
        r: 0.4 + Math.random() * 0.9,
        v: 4 + Math.random() * 10,
        p: Math.random() * Math.PI * 2,
        c: Math.random(),
      }))
    }

    const draw = (time: number) => {
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      ctx.clearRect(0, 0, width, height)
      for (const m of motes) {
        const y = reduced ? m.y : (((m.y - (time / 1000) * m.v) % (height + 20)) + height + 20) % (height + 20) - 10
        const x = reduced ? m.x : m.x + Math.sin(time / 2600 + m.p) * 6
        const twinkle = reduced ? 0.7 : 0.45 + 0.55 * (0.5 + 0.5 * Math.sin(time / 900 + m.p * 3))
        ctx.beginPath()
        ctx.fillStyle =
          m.c > 0.9 ? `rgba(72,200,255,${0.5 * twinkle})` : m.c > 0.8 ? `rgba(149,107,255,${0.45 * twinkle})` : `rgba(220,228,238,${0.4 * twinkle})`
        ctx.arc(x, y, m.r, 0, Math.PI * 2)
        ctx.fill()
      }
    }

    seed()
    if (reduced) {
      draw(0)
      return
    }
    let raf = 0
    let running = false
    const loop = (time: number) => {
      draw(time)
      raf = requestAnimationFrame(loop)
    }
    const start = () => {
      if (running) return
      running = true
      raf = requestAnimationFrame(loop)
    }
    const stop = () => {
      running = false
      cancelAnimationFrame(raf)
    }
    const observer = new IntersectionObserver(([entry]) => (entry.isIntersecting ? start() : stop()))
    observer.observe(canvas)
    window.addEventListener('resize', seed)
    return () => {
      stop()
      observer.disconnect()
      window.removeEventListener('resize', seed)
    }
  }, [reduced])

  return <canvas ref={ref} aria-hidden className="pointer-events-none absolute inset-0 h-full w-full" />
}

/** One capability row: index, a signal trace that draws itself, the name, a note. */
function Capability({ index, label, note, order }: { index: string; label: string; note: string; order: number }) {
  const ref = useRef<HTMLLIElement>(null)
  const reduced = useAppStore((s) => s.reduced)

  useEffect(() => {
    const el = ref.current
    if (!el || reduced) return
    const path = el.querySelector('path')
    const name = el.querySelector('[data-cap-name]')
    const ctx = gsap.context(() => {
      gsap.set(path, { strokeDasharray: 1, strokeDashoffset: 1 })
      gsap
        .timeline({ scrollTrigger: { trigger: el, start: 'top 90%' }, delay: order * 0.08 })
        // clearProps, so that nothing inline is left to fight the hover shift below
        .from(name, { yPercent: 110, duration: 1.1, ease: 'expo.out', clearProps: 'transform' }, 0)
        .to(path, { strokeDashoffset: 0, duration: 1.3, ease: 'power2.inOut' }, 0.1)
    }, el)
    // hovering replays the trace
    const replay = () => gsap.fromTo(path, { strokeDashoffset: 1 }, { strokeDashoffset: 0, duration: 0.9, ease: 'power2.inOut' })
    el.addEventListener('pointerenter', replay)
    return () => {
      el.removeEventListener('pointerenter', replay)
      ctx.revert()
    }
  }, [order, reduced])

  return (
    <li
      ref={ref}
      className="group/cap grid grid-cols-[1.75rem_3.5rem_minmax(0,1fr)] items-center gap-x-4 gap-y-1.5 border-t border-ink/12 py-5 md:py-6"
    >
      <span className="eyebrow text-chrome">{index}</span>
      <svg viewBox="0 0 120 24" aria-hidden className="h-6 w-full" fill="none">
        <path d={TRACES[order]} stroke={TRACE_COLORS[order]} strokeWidth="1.1" pathLength={1} strokeLinecap="round" />
      </svg>
      <span className="overflow-hidden">
        <span
          data-cap-name
          className="block font-display text-[1.25rem] font-medium leading-[1.1] tracking-[-0.03em] text-ink transition-[translate] duration-700 ease-expo group-hover/cap:translate-x-2 md:text-[clamp(1.5rem,2.2vw,2.1rem)]"
        >
          {label}
        </span>
      </span>
      <p className="col-span-1 col-start-3 text-[14px] leading-[1.7] text-mist transition-colors duration-500 group-hover/cap:text-ink/85">
        {note}
      </p>
    </li>
  )
}

export function About() {
  const site = useSite()
  const ui = useUI()
  const about = site.about
  const tags = useRef<HTMLDivElement>(null)
  const reduced = useAppStore((s) => s.reduced)

  useEffect(() => {
    const el = tags.current
    if (!el || reduced) return
    const ctx = gsap.context(() => {
      gsap.from('[data-skill]', {
        autoAlpha: 0,
        scale: 0.86,
        y: 14,
        duration: 0.9,
        ease: 'expo.out',
        stagger: 0.045,
        // not once: true, see Reveal
        scrollTrigger: { trigger: el, start: 'top 92%' },
      })
    }, el)
    return () => ctx.revert()
  }, [reduced])

  return (
    /* No overflow-hidden here: it would turn this section into the sticky
       column's scroll container, and the column would stop following the page. */
    <section id="about" className="relative z-[2] bg-abyss pb-[16vh] pt-[15vh]" aria-label={about.title}>
      <Dust />

      <div className="gutter relative">
        <div className="grid grid-cols-12 gap-x-6 gap-y-12">
          <div className="col-span-12 md:sticky md:top-28 md:col-span-6 md:self-start">
            <Reveal>
              <p data-reveal className="eyebrow text-chrome">
                {ui.about.eyebrow}
              </p>
              <MaskedWords
                as="h2"
                text={about.title}
                className="mt-6 font-display text-[clamp(2.8rem,6.6vw,6.75rem)] font-medium leading-[0.9] tracking-[-0.045em] text-ink"
              />
            </Reveal>

            {/* Replace everything in brackets in src/data/site.ts */}
            <Reveal className="mt-12">
              <dl data-reveal className="grid grid-cols-[auto_1fr] gap-x-8 gap-y-3">
                <dt className="eyebrow">{ui.about.name}</dt>
                <dd className="font-display text-sm tracking-[0.06em] text-ink">{about.creator.name}</dd>
                <dt className="eyebrow">{ui.about.role}</dt>
                <dd className="font-display text-sm tracking-[0.06em] text-ink">{about.creator.role}</dd>
                <dt className="eyebrow">{ui.about.basedIn}</dt>
                <dd className="font-display text-sm tracking-[0.06em] text-ink">{about.creator.location}</dd>
              </dl>
              <p data-reveal className="mt-8 max-w-[44ch] font-display text-[clamp(1.15rem,1.6vw,1.5rem)] leading-[1.5] text-chrome">
                {about.creator.statement}
              </p>
              <p data-reveal className="mt-5 max-w-[46ch] text-[15px] leading-[1.8] text-mist">
                {about.creator.bio}
              </p>
            </Reveal>
          </div>

          <div className="col-span-12 md:col-span-6">
            <Reveal>
              <p data-reveal className="eyebrow mb-8 text-chrome">
                {ui.about.whatIDo}
              </p>
            </Reveal>
            <ul className="border-b border-ink/12">
              {about.capabilities.map((capability, i) => (
                <Capability key={capability.label} index={`0${i + 1}`} label={capability.label} note={capability.note} order={i} />
              ))}
            </ul>

            <div ref={tags} className="mt-12">
              <Rule />
              <p className="eyebrow mt-8 text-chrome">{ui.about.tools}</p>
              <ul className="mt-5 flex flex-wrap gap-2">
                {about.skills.map((skill) => (
                  <li key={skill}>
                    <span
                      data-skill
                      className="inline-block border border-ink/16 px-4 py-2 font-display text-[11px] tracking-[0.2em] text-chrome transition-colors duration-500 hover:border-ink hover:bg-ink hover:text-void"
                    >
                      {skill}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
