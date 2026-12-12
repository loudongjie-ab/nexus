import { useEffect, useRef } from 'react'
import { MaskedWords, Reveal, Rule } from '../components/Reveal'
import { WorkSceneHost } from '../components/WorkSceneHost'
import { type Work } from '../data/works'
import { gsap } from '../lib/gsap'
import { useSite, useUI, useWorks } from '../lib/i18n'
import { useAppStore } from '../store/app'

/**
 * Where each work sits on the 12-column grid. Wide and tall covers alternate
 * and the rows interlock vertically, so the collection reads as a hung
 * exhibition rather than a grid of cards. (cover, info, lift)
 */
const LAYOUT = [
  { cover: 'md:col-span-7', info: 'md:col-span-4 md:col-start-9', lift: '' },
  { cover: 'md:col-span-5 md:col-start-6', info: 'md:col-span-4 md:col-start-1 md:row-start-1', lift: 'md:-mt-[14vh]' },
  { cover: 'md:col-span-5 md:col-start-2', info: 'md:col-span-4 md:col-start-8', lift: '' },
  { cover: 'md:col-span-7 md:col-start-6', info: 'md:col-span-4 md:col-start-1 md:row-start-1', lift: 'md:-mt-[11vh]' },
  { cover: 'md:col-span-7', info: 'md:col-span-4 md:col-start-9', lift: 'md:-mt-[7vh]' },
  { cover: 'md:col-span-5 md:col-start-8', info: 'md:col-span-4 md:col-start-1 md:row-start-1', lift: 'md:-mt-[13vh]' },
]

function WorkCard({ work, index }: { work: Work; index: number }) {
  const ref = useRef<HTMLElement>(null)
  const cover = useRef<HTMLButtonElement>(null)
  const openWork = useAppStore((s) => s.openWork)
  const reduced = useAppStore((s) => s.reduced)
  const ui = useUI()
  const layout = LAYOUT[index]
  // When the text sits left of its cover it reads right-aligned, towards the image.
  const mirrored = layout.info.includes('col-start-1')

  // Scroll entrance: the cover unfolds from its centre, the numeral writes itself in.
  useEffect(() => {
    const el = ref.current
    if (!el || reduced) return
    const ctx = gsap.context(() => {
      gsap.fromTo(
        '[data-work-id]',
        { clipPath: 'inset(14% 8% 14% 8%)', y: 70 },
        {
          clipPath: 'inset(0% 0% 0% 0%)',
          y: 0,
          duration: 1.7,
          ease: 'expo.out',
          // not once: true, see Reveal
          scrollTrigger: { trigger: el, start: 'top 86%' },
        },
      )
      gsap.fromTo(
        '[data-work-index]',
        { autoAlpha: 0, x: -30 },
        {
          autoAlpha: 1,
          x: 0,
          duration: 1.4,
          ease: 'expo.out',
          delay: 0.25,
          // not once: true, see Reveal
          scrollTrigger: { trigger: el, start: 'top 86%' },
        },
      )
    }, el)
    return () => ctx.revert()
  }, [ref, reduced])

  // 3D tilt: the cover leans towards the cursor and settles back on leave.
  useEffect(() => {
    const el = cover.current
    if (!el || reduced) return
    gsap.set(el, { transformPerspective: 1200 })
    const rx = gsap.quickTo(el, 'rotationX', { duration: 0.8, ease: 'power3' })
    const ry = gsap.quickTo(el, 'rotationY', { duration: 0.8, ease: 'power3' })
    const move = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse') return
      const r = el.getBoundingClientRect()
      const px = (e.clientX - r.left) / r.width - 0.5
      const py = (e.clientY - r.top) / r.height - 0.5
      ry(px * 6)
      rx(-py * 6)
    }
    const leave = () => {
      rx(0)
      ry(0)
    }
    el.addEventListener('pointermove', move)
    el.addEventListener('pointerleave', leave)
    return () => {
      el.removeEventListener('pointermove', move)
      el.removeEventListener('pointerleave', leave)
      rx.tween?.kill()
      ry.tween?.kill()
    }
  }, [reduced])

  const open = () => {
    const rect = cover.current?.getBoundingClientRect()
    openWork(work.id, rect ? { top: rect.top, right: rect.right, bottom: rect.bottom, left: rect.left } : null)
  }

  return (
    <article
      ref={ref}
      className={`group relative grid grid-cols-12 gap-x-6 gap-y-7 ${work.format === 'wide' ? 'md:items-end' : 'md:items-center'} ${layout.lift}`}
    >
      {/* light behind the cover: appears while the work is hovered */}
      <div
        aria-hidden
        className="pointer-events-none absolute left-1/2 top-1/2 -z-[1] aspect-square w-[56vw] max-w-[820px] -translate-x-1/2 -translate-y-1/2 rounded-full opacity-0 blur-[90px] transition-opacity duration-1000 group-hover:opacity-100"
        style={{ background: `radial-gradient(circle, ${work.accent}30 0%, transparent 68%)` }}
      />

      <div className={`relative col-span-12 ${layout.cover}`}>
        <span
          aria-hidden
          data-work-index
          className="pointer-events-none absolute -left-[0.06em] -top-[0.52em] z-[2] font-display text-[clamp(5rem,11vw,10.5rem)] font-light leading-none text-transparent"
          style={{ WebkitTextStroke: '1px rgba(242,242,242,0.34)' }}
        >
          {work.index}
        </span>

        <button
          ref={cover}
          type="button"
          onClick={open}
          aria-label={`${ui.works.openAria} ${work.title}`}
          data-cursor={work.cursor}
          data-work-id={work.id}
          className="work-cover relative block w-full overflow-hidden bg-abyss will-change-transform"
          style={{ aspectRatio: work.format === 'wide' ? '16 / 10' : '4 / 5', touchAction: 'pan-y' }}
        >
          <span className="absolute inset-0 block transition-transform duration-[1600ms] ease-expo group-hover:scale-[1.045]">
            <WorkSceneHost work={work} />
          </span>
          {/* a hairline that brightens under the cursor */}
          <span
            aria-hidden
            className="pointer-events-none absolute inset-0 border border-ink/0 transition-colors duration-700 group-hover:border-ink/15"
          />
        </button>
      </div>

      <Reveal className={`col-span-12 ${layout.info}`}>
        <div className={`max-w-[30rem] ${mirrored ? 'md:ml-auto md:text-right' : ''}`}>
          <p data-reveal className="eyebrow text-chrome">
            {work.category}
          </p>
          <h3
            data-reveal
            className="mt-4 font-display text-[clamp(2.1rem,4.4vw,4.5rem)] font-medium leading-[0.95] tracking-[-0.035em] text-ink"
          >
            <button
              type="button"
              onClick={open}
              data-cursor={work.cursor}
              className="text-left transition-transform duration-700 ease-expo group-hover:translate-x-2"
            >
              {work.title}
            </button>
          </h3>
          <p data-reveal className="mt-5 max-w-[34ch] text-[15px] leading-[1.8] text-mist">
            {work.summary}
          </p>
          <p data-reveal className="mt-7">
            <button
              type="button"
              onClick={open}
              data-cursor={work.cursor}
              className="work-open eyebrow inline-flex items-center gap-3 text-ink"
            >
              <span className="relative inline-block">
                {ui.works.open}
                <span
                  aria-hidden
                  className="work-open-line absolute -bottom-1.5 left-0 h-px w-full bg-chrome"
                />
              </span>
              <span aria-hidden className="work-open-arrow">
                →
              </span>
            </button>
          </p>
        </div>
      </Reveal>
    </article>
  )
}

export function Works() {
  const site = useSite()
  const ui = useUI()
  const works = useWorks()
  return (
    <section id="works" className="relative z-[2] bg-void pb-[16vh] pt-[15vh]" aria-label={site.works.title}>
      <div className="gutter">
        <header className="grid grid-cols-12 items-end gap-x-6 gap-y-6">
          <Reveal className="col-span-12 md:col-span-2">
            <p data-reveal className="eyebrow text-chrome">
              {ui.works.eyebrow.map((line, i) => (
                <span key={line}>
                  {i > 0 && <br />}
                  {line}
                </span>
              ))}
            </p>
          </Reveal>
          <Reveal className="col-span-12 md:col-span-7">
            <MaskedWords
              as="h2"
              text={site.works.title}
              className="font-display text-[clamp(3.2rem,9.4vw,10rem)] font-medium leading-[0.86] tracking-[-0.045em] text-ink"
            />
          </Reveal>
          <Reveal className="col-span-12 md:col-span-3">
            <p data-reveal className="eyebrow md:text-right">
              {site.works.subtitle}
            </p>
            <p data-reveal className="mt-4 text-[15px] leading-[1.8] text-mist md:text-right">
              {ui.works.lead}
            </p>
          </Reveal>
        </header>

        <Rule className="mt-12" />

        <div className="mt-[9vh] flex flex-col gap-[14vh] md:gap-[17vh]">
          {works.map((work, i) => (
            <WorkCard key={work.id} work={work} index={i} />
          ))}
        </div>
      </div>
    </section>
  )
}
