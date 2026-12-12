import { useGSAP } from '@gsap/react'
import { useRef } from 'react'
import { gsap } from '../lib/gsap'
import { useSite, useUI } from '../lib/i18n'
import { useAppStore } from '../store/app'

const SCHEDULE = [
  { key: 'title', enter: 0.03, exit: 0.2 },
  { key: '0', enter: 0.3, exit: 0.45 },
  { key: '1', enter: 0.52, exit: 0.67 },
  { key: '2', enter: 0.74, exit: 0.9 },
]

/**
 * The digital universe's DOM layer: a tall scroll track with a pinned frame.
 * Captions fade through as the camera crosses the space behind them.
 */
export function UniverseSection() {
  const ref = useRef<HTMLElement>(null)
  const reduced = useAppStore((s) => s.reduced)
  const webgl = useAppStore((s) => s.webgl)
  const site = useSite()
  const ui = useUI()
  const { intro, chapters } = site.universe
  const titleLines = site.universe.titleLines

  useGSAP(
    () => {
      if (reduced || !ref.current) return
      const tl = gsap.timeline({
        scrollTrigger: { trigger: ref.current, start: 'top top', end: 'bottom bottom', scrub: 0.6 },
        defaults: { ease: 'power2.inOut' },
      })
      // Normalise the timeline to 0..1 so positions read as journey progress.
      tl.to({ _: 0 }, { _: 1, duration: 1, ease: 'none' }, 0)

      const hidden = { autoAlpha: 0, y: 70 }
      const shown = { autoAlpha: 1, y: 0, duration: 0.06, ease: 'power2.out' }
      const gone = { autoAlpha: 0, y: -70, duration: 0.06, ease: 'power2.in' }
      for (const { key, enter, exit } of SCHEDULE) {
        tl.fromTo(`[data-chapter="${key}"]`, hidden, shown, enter).to(`[data-chapter="${key}"]`, gone, exit)
      }
      tl.fromTo('[data-rail]', { scaleX: 0 }, { scaleX: 1, duration: 1, ease: 'none' }, 0)
      // The rail lives at the bottom of the pinned frame: clear it before the
      // frame scrolls away under the fixed navigation.
      tl.to('[data-rail-wrap]', { autoAlpha: 0, duration: 0.05, ease: 'none' }, 0.94)
    },
    { scope: ref, dependencies: [reduced] },
  )

  const chapter = (i: number) => {
    const c = chapters[i]
    const alignRight = i !== 1
    return (
      <div
        key={c.index}
        data-chapter={String(i)}
        className={`caption absolute top-1/2 max-w-[30ch] -translate-y-1/2 ${alignRight ? 'right-0 text-right' : 'left-0'}`}
      >
        <p className="eyebrow text-chrome">
          {c.index} — {c.label}
        </p>
        <p className="mt-4 text-[15px] leading-[1.8] text-ink md:text-base">{c.text}</p>
      </div>
    )
  }

  // Without WebGL there is nothing to travel through, and with reduced motion
  // the journey itself is the motion: both get everything on one quiet page.
  if (reduced || !webgl) {
    return (
      <section id="universe" className="gutter relative z-[2] py-[18vh]">
        <h2 className="font-display text-[clamp(2.4rem,7vw,7rem)] leading-[0.95] tracking-[-0.02em]">
          {titleLines.map((line, i) => (
            <span key={line}>
              {i > 0 && <br />}
              {line}
            </span>
          ))}
        </h2>
        <p className="mt-8 max-w-[38ch] text-[15px] leading-[1.8] text-mist">{intro}</p>
        <div className="mt-14 grid gap-10 md:grid-cols-3">
          {chapters.map((c) => (
            <div key={c.index}>
              <p className="eyebrow text-chrome">
                {c.index} — {c.label}
              </p>
              <p className="mt-3 text-[15px] leading-[1.8] text-ink">{c.text}</p>
            </div>
          ))}
        </div>
      </section>
    )
  }

  return (
    <section id="universe" ref={ref} className="relative z-[2] h-[420vh]">
      <div className="sticky top-0 h-svh overflow-hidden">
        {/* full-bleed scrims: text sits on top of live 3D and needs to stay readable */}
        <div aria-hidden className="pointer-events-none absolute inset-x-0 top-0 h-40 bg-gradient-to-b from-void/90 via-void/45 to-transparent" />
        <div aria-hidden className="pointer-events-none absolute inset-x-0 bottom-0 h-44 bg-gradient-to-t from-void/90 via-void/45 to-transparent" />

        {/* The gutter is an ancestor of the positioned layer on purpose: absolutely
            positioned captions sit against their padding box, so without it they
            would ignore the page gutter and touch the screen edges. */}
        <div className="gutter h-full">
          <div className="relative h-full">
            <div data-chapter="title" className="caption absolute left-0 top-[17%]">
              <p className="eyebrow mb-6 max-w-[46ch] text-chrome">{intro}</p>
              <h2 className="font-display text-[clamp(2.4rem,7.2vw,7.4rem)] leading-[0.95] tracking-[-0.025em] text-ink">
                {titleLines.map((line, i) => (
                  <span key={line}>
                    {i > 0 && <br />}
                    {line}
                  </span>
                ))}
              </h2>
            </div>

            {[0, 1, 2].map(chapter)}

            <div data-rail-wrap className="absolute inset-x-0 bottom-0 flex items-center gap-5 pb-8">
              <span className="eyebrow">{ui.universe.departure}</span>
              <div className="h-px flex-1 bg-ink/12">
                <div data-rail className="h-px w-full origin-left bg-chrome" />
              </div>
              <span className="eyebrow">{ui.universe.arrival}</span>
            </div>
          </div>
        </div>
      </div>
      <span className="sr-only">{site.universe.title}</span>
    </section>
  )
}
