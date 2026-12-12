import { useEffect, useState } from 'react'
import { MaskedWords, Reveal, Rule } from '../components/Reveal'
import { SceneCanvas } from '../components/SceneCanvas'
import { labelOf, lightModes, schemes, shapes } from '../data/lab'
import { quality } from '../lib/device'
import { useViewportPresence } from '../lib/hooks'
import { useLang, useSite, useUI } from '../lib/i18n'
import { clamp } from '../lib/math'
import { useScenePointer } from '../lib/scenePointer'
import { selectPaused, useAppStore } from '../store/app'
import { useLabStore } from '../store/lab'
import { CAMERA_Z, labView, LabScene } from '../three/lab/LabStage'
import { LabPanel } from './LabPanel'

/** Frames per second, measured rather than assumed. Updated once a second. */
function useFps(active: boolean) {
  const [fps, setFps] = useState(0)
  useEffect(() => {
    if (!active) return
    let raf = 0
    let frames = 0
    let last = performance.now()
    const tick = (now: number) => {
      frames++
      if (now - last >= 1000) {
        setFps(Math.round((frames * 1000) / (now - last)))
        frames = 0
        last = now
      }
      raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [active])
  return fps
}

function LabFallback() {
  const ui = useUI()
  return (
    <div className="absolute inset-0 grid place-items-center bg-abyss">
      <p className="eyebrow px-6 text-center">{ui.lab.needsWebgl}</p>
    </div>
  )
}

/**
 * The laboratory. One live sculpture on the left, the controls that drive it
 * on the right. The stage mounts its WebGL context only near the viewport and
 * renders only while it is on screen.
 */
export function Playground() {
  const webgl = useAppStore((s) => s.webgl)
  const tier = useAppStore((s) => s.tier)
  const reduced = useAppStore((s) => s.reduced)
  const paused = useAppStore(selectPaused)
  const [broken, setBroken] = useState(false)
  const lab = useLabStore()
  const site = useSite()
  const ui = useUI()
  const lang = useLang()
  const q = quality[tier]
  const { ref, near, visible } = useViewportPresence<HTMLDivElement>()
  const { pointer, handlers } = useScenePointer(true)
  // Only a live scene has a frame rate, a drag surface and a view to zoom or reset.
  const live = webgl && !broken
  const fps = useFps(visible && live)

  const zoom = (factor: number) => {
    labView.target = clamp(labView.target * factor, 0.6, 2.2)
  }
  const resetView = () => {
    pointer.orbitX = 0
    pointer.orbitY = 0
    labView.target = 1
  }

  const readout: [string, string][] = [
    [ui.lab.readout.shape, labelOf(shapes, lab.shape, lang)],
    [ui.lab.readout.color, labelOf(schemes, lab.scheme, lang)],
    [ui.lab.readout.lighting, labelOf(lightModes, lab.light, lang)],
    [ui.lab.readout.particles, lab.particles.toLocaleString(lang === 'zh' ? 'zh-CN' : 'en-US')],
    [ui.lab.readout.speed, `${lab.speed.toFixed(2)}×`],
  ]

  return (
    <section id="experiments" className="relative z-[2] bg-void pb-[16vh] pt-[15vh]" aria-label={site.lab.title}>
      <div className="gutter">
        <header className="grid grid-cols-12 items-end gap-x-6 gap-y-6">
          <Reveal className="col-span-12 md:col-span-2">
            <p data-reveal className="eyebrow text-chrome">
              {ui.lab.eyebrow.map((line, i) => (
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
              text={site.lab.title}
              className="font-display text-[clamp(2.6rem,7.6vw,8rem)] font-medium leading-[0.9] tracking-[-0.045em] text-ink"
            />
          </Reveal>
          <Reveal className="col-span-12 md:col-span-3">
            <p data-reveal className="text-[15px] leading-[1.8] text-mist md:text-right">
              <span className="lg:hidden">{site.lab.introStacked}</span>
              <span className="hidden lg:inline">{site.lab.intro}</span>
            </p>
            <p data-reveal className="eyebrow mt-4 md:text-right">
              {ui.lab.nothingPreRendered}
            </p>
          </Reveal>
        </header>

        <Rule className="mt-12" />

        <div className="mt-10 grid grid-cols-12 items-start gap-6">
          <Reveal className="col-span-12 lg:sticky lg:top-24 lg:col-span-8">
            <div ref={ref} className="relative border border-ink/10 bg-abyss md:aspect-[4/3] md:overflow-hidden">
              <div
                data-scene
                className="relative aspect-square overflow-hidden bg-abyss md:absolute md:inset-0 md:aspect-auto"
                style={{ touchAction: 'pan-y' }}
                {...handlers}
                onPointerCancel={handlers.onPointerUp}
                onDoubleClick={resetView}
              >
                {near ? (
                  <SceneCanvas
                    active={visible && !paused}
                    fallback={<LabFallback />}
                    onError={() => setBroken(true)}
                    dpr={[1, Math.min(q.dprMax, 1.5)]}
                    camera={{ position: [0, 0, CAMERA_Z], fov: 36 }}
                  >
                    <LabScene pointer={pointer} reduced={reduced} />
                  </SceneCanvas>
                ) : (
                  <LabFallback />
                )}

                {/* stage HUD */}
                <div className="pointer-events-none absolute inset-x-0 top-0 flex flex-col items-start gap-1 p-4 md:flex-row md:items-start md:justify-between md:p-5">
                  {live ? (
                    <p className="caption eyebrow whitespace-nowrap text-chrome">
                      <span aria-hidden className="mr-3 inline-block h-1.5 w-1.5 animate-pulse rounded-full bg-ion align-[1px]" />
                      {ui.lab.livePrefix}
                      {fps}
                      {ui.lab.liveSuffix}
                    </p>
                  ) : (
                    <p className="caption eyebrow whitespace-nowrap">{ui.lab.staticPreview}</p>
                  )}
                  {live && <p className="caption eyebrow whitespace-nowrap">{ui.lab.dragRotate}</p>}
                </div>
              </div>

              {/* Readout and view controls. On a narrow screen they cannot share the
                  foot of the scene without covering each other, so they form a bar
                  beneath it; from md up they overlay the scene's foot. Clipped here on
                  narrow screens: a caption's soft dark pool is wider than its text and
                  would otherwise widen the page. */}
              <div className="relative flex flex-col gap-4 overflow-hidden border-t border-ink/10 p-4 md:absolute md:inset-x-0 md:bottom-0 md:flex-row md:items-end md:justify-between md:overflow-visible md:border-t-0 md:p-0">
                <dl className="caption pointer-events-none grid grid-cols-[auto_auto] gap-x-5 gap-y-1 md:p-5">
                  {readout.map(([name, value]) => (
                    <div key={name} className="contents">
                      <dt className="eyebrow">{name}</dt>
                      <dd className="font-display text-[11px] tracking-[0.18em] text-ink">{value}</dd>
                    </div>
                  ))}
                </dl>

                {live && (
                  <div className="flex items-center justify-end gap-2 md:p-4">
                    <button type="button" onClick={() => zoom(1 / 1.25)} aria-label={ui.lab.zoomOut} data-cursor="link" className="lab-round">
                      −
                    </button>
                    <button type="button" onClick={() => zoom(1.25)} aria-label={ui.lab.zoomIn} data-cursor="link" className="lab-round">
                      +
                    </button>
                    <button type="button" onClick={resetView} data-cursor="link" className="lab-round lab-round--wide">
                      {ui.lab.resetView}
                    </button>
                  </div>
                )}
              </div>
            </div>
          </Reveal>

          <Reveal className="col-span-12 lg:col-span-4" delay={0.1}>
            <LabPanel />
          </Reveal>
        </div>
      </div>
    </section>
  )
}
