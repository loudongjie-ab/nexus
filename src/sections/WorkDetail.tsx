import { useGSAP } from '@gsap/react'
import { useEffect, useRef, useState } from 'react'
import { WorkSceneHost } from '../components/WorkSceneHost'
import type { WorkId } from '../data/works'
import { gsap } from '../lib/gsap'
import { useUI, useWorks } from '../lib/i18n'
import { useAppStore } from '../store/app'

/** `inset()` that matches a rectangle on screen: the overlay grows out of the cover. */
function insetOf(rect: { top: number; right: number; bottom: number; left: number } | null) {
  const vw = window.innerWidth
  const vh = window.innerHeight
  if (!rect) return `inset(${vh * 0.42}px ${vw * 0.3}px ${vh * 0.42}px ${vw * 0.3}px)`
  return `inset(${rect.top}px ${vw - rect.right}px ${vh - rect.bottom}px ${rect.left}px)`
}

/**
 * Full-screen work view. It expands out of the cover that was clicked, shows
 * the same live scene at full size (draggable), and collapses back into place.
 */
export function WorkDetail() {
  const activeId = useAppStore((s) => s.activeWork)
  const openWork = useAppStore((s) => s.openWork)
  const closeWork = useAppStore((s) => s.closeWork)
  const reduced = useAppStore((s) => s.reduced)
  const ui = useUI()
  const works = useWorks()
  const [mounted, setMounted] = useState(false)
  const [current, setCurrent] = useState<WorkId>(works[0].id)

  const root = useRef<HTMLDivElement>(null)
  const stage = useRef<HTMLDivElement>(null)
  const closeBtn = useRef<HTMLButtonElement>(null)
  const wasOpen = useRef(false)
  const timeline = useRef<gsap.core.Timeline | null>(null)
  const returnFocus = useRef<HTMLElement | null>(null)

  const work = works.find((w) => w.id === current) ?? works[0]

  const step = (dir: number) => {
    const i = works.findIndex((w) => w.id === activeId)
    openWork(works[(i + dir + works.length) % works.length].id, null)
  }

  useEffect(() => {
    if (!activeId) return
    returnFocus.current = document.activeElement as HTMLElement | null
    setCurrent(activeId)
    setMounted(true)
    const id = requestAnimationFrame(() => closeBtn.current?.focus())
    return () => cancelAnimationFrame(id)
  }, [activeId])

  // Open, switch and close are three timelines on one always-present sheet.
  useGSAP(
    () => {
      const r = root.current
      if (!r) return
      timeline.current?.kill()

      if (activeId) {
        if (!wasOpen.current) {
          wasOpen.current = true
          if (reduced) {
            gsap.set(r, { visibility: 'visible', clipPath: 'inset(0px 0px 0px 0px)' })
            gsap.set('[data-detail="item"]', { autoAlpha: 1, y: 0 })
            return
          }
          timeline.current = gsap
            .timeline()
            .fromTo(
              r,
              { visibility: 'visible', clipPath: insetOf(useAppStore.getState().workOrigin) },
              { clipPath: 'inset(0px 0px 0px 0px)', duration: 1.1, ease: 'expo.inOut' },
            )
            .fromTo(stage.current, { scale: 1.16, autoAlpha: 0.01 }, { scale: 1, autoAlpha: 1, duration: 1.7, ease: 'expo.out' }, 0.1)
            .fromTo(
              '[data-detail="item"]',
              { autoAlpha: 0, y: 28 },
              { autoAlpha: 1, y: 0, duration: 1.1, stagger: 0.06, ease: 'expo.out' },
              0.65,
            )
        } else if (!reduced) {
          // moving between works while the view is open
          timeline.current = gsap
            .timeline()
            .to('[data-detail="item"]', { autoAlpha: 0, y: -18, duration: 0.3, ease: 'power2.in', stagger: 0.02 })
            .fromTo(
              '[data-detail="item"]',
              { autoAlpha: 0, y: 28 },
              { autoAlpha: 1, y: 0, duration: 0.8, stagger: 0.05, ease: 'expo.out' },
              '>0.08',
            )
        }
        return
      }

      if (wasOpen.current) {
        wasOpen.current = false
        const finish = () => {
          gsap.set(r, { visibility: 'hidden', clipPath: 'inset(50% 50% 50% 50%)' })
          setMounted(false)
          returnFocus.current?.focus?.()
        }
        if (reduced) {
          finish()
          return
        }
        const cover = document.querySelector(`[data-work-id="${current}"]`)
        timeline.current = gsap
          .timeline({ onComplete: finish })
          .to('[data-detail="item"]', { autoAlpha: 0, y: 16, duration: 0.35, ease: 'power2.in', stagger: 0.02 }, 0)
          .to(stage.current, { scale: 1.08, duration: 1, ease: 'expo.inOut' }, 0)
          .to(r, { clipPath: insetOf(cover?.getBoundingClientRect() ?? null), duration: 1, ease: 'expo.inOut' }, 0.08)
      }
    },
    { dependencies: [activeId, reduced], revertOnUpdate: false },
  )

  useEffect(() => {
    if (!activeId) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closeWork()
      else if (e.key === 'ArrowRight') step(1)
      else if (e.key === 'ArrowLeft') step(-1)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeId])

  return (
    <div
      ref={root}
      role="dialog"
      aria-modal="true"
      aria-label={`${work.title} — ${ui.detail.viewAria}`}
      className="fixed inset-0 z-[70] bg-void"
      style={{ visibility: 'hidden', clipPath: 'inset(50% 50% 50% 50%)' }}
    >
      {/* the work itself, at full size */}
      <div ref={stage} className="absolute inset-0 origin-center">
        {mounted && <WorkSceneHost work={work} detail />}
      </div>

      <div aria-hidden className="pointer-events-none absolute inset-x-0 bottom-0 h-[68%] bg-gradient-to-t from-void/95 via-void/60 to-transparent" />
      <div aria-hidden className="pointer-events-none absolute inset-x-0 top-0 h-36 bg-gradient-to-b from-void/85 to-transparent" />

      <div className="gutter absolute inset-x-0 top-0 flex items-center justify-between pt-6 md:pt-8">
        <p data-detail="item" className="eyebrow">
          {ui.detail.eyebrow}
        </p>
        <button
          ref={closeBtn}
          type="button"
          onClick={closeWork}
          data-cursor={ui.detail.cursorClose}
          aria-label={ui.detail.closeAria}
          className="eyebrow text-ink"
        >
          {ui.detail.close}
        </button>
      </div>

      {/* The captions' soft dark pools extend past their text. Clipped here, so that on
          a small screen they neither widen the scroller nor let it be shoved sideways
          when the browse buttons take focus. Clipping is impossible on the scroller
          itself: a scroll container turns `clip` into a hidden, still scrollable overflow. */}
      <div className="absolute inset-x-0 bottom-0 max-h-[78svh] overflow-y-auto md:max-h-none md:overflow-visible">
        <div className="gutter gutter-scroll contain-paint grid grid-cols-12 items-end gap-x-6 gap-y-5 pb-7 md:contain-none md:pb-10">
          <div className="col-span-12 md:col-span-8">
            <p data-detail="item" className="caption eyebrow text-chrome">
              {work.index} — {work.category}
            </p>
            <h2
              data-detail="item"
              className="caption mt-3 font-display text-[clamp(2.5rem,7.2vw,7.75rem)] font-medium leading-[0.88] tracking-[-0.045em] text-ink"
            >
              {work.title}
            </h2>
            <p data-detail="item" className="caption mt-5 max-w-[58ch] text-[15px] leading-[1.8] text-ink/85 md:mt-6 md:text-base">
              {work.description}
            </p>
          </div>

          <div className="col-span-12 md:col-span-4">
            {/* Meta and browsing stack on a narrow screen: side by side they overrun it. */}
            <div data-detail="item" className="flex flex-col gap-5 md:flex-row md:items-end md:justify-end md:gap-6">
              <dl className="flex gap-10">
                <div>
                  <dt className="eyebrow">{ui.detail.year}</dt>
                  <dd className="tnum mt-1 whitespace-nowrap font-display text-sm text-ink">{work.year}</dd>
                </div>
                <div>
                  <dt className="eyebrow">{ui.detail.medium}</dt>
                  <dd className="mt-1 whitespace-nowrap font-display text-sm text-ink">{work.medium}</dd>
                </div>
              </dl>
              <div className="flex items-center justify-end gap-3 md:justify-start">
                <button
                  type="button"
                  onClick={() => step(-1)}
                  data-cursor={ui.detail.cursorPrev}
                  data-magnetic
                  aria-label={ui.detail.prevAria}
                  className="detail-nav"
                >
                  ←
                </button>
                <span className="eyebrow tnum whitespace-nowrap text-center">
                  {work.index} / {String(works.length).padStart(2, '0')}
                </span>
                <button type="button" onClick={() => step(1)} data-cursor={ui.detail.cursorNext} data-magnetic aria-label={ui.detail.nextAria} className="detail-nav">
                  →
                </button>
              </div>
            </div>
          </div>

          {/* Spans the whole sheet: it is wider than the meta column beside the text. */}
          <p data-detail="item" className="caption eyebrow hidden whitespace-nowrap text-right md:col-span-12 md:block">
            {ui.detail.hint}
          </p>
        </div>
      </div>
    </div>
  )
}
