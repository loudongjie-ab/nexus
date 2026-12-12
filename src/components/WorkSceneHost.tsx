import { useEffect } from 'react'
import { quality } from '../lib/device'
import { useViewportPresence } from '../lib/hooks'
import { useUI } from '../lib/i18n'
import { useScenePointer } from '../lib/scenePointer'
import { selectPaused, useAppStore } from '../store/app'
import { scenes } from '../three/covers'
import type { Work } from '../data/works'
import { SceneCanvas } from './SceneCanvas'

/** Shown while WebGL is unavailable or a scene fails: the work's own light, frozen. */
export function WorkFallback({ work }: { work: Work }) {
  const ui = useUI()
  return (
    <div
      className="absolute inset-0"
      role="img"
      aria-label={ui.workFallback.staticPreview(work.title)}
      style={{
        background: `radial-gradient(70% 70% at 50% 45%, ${work.accent}38 0%, ${work.accent}16 40%, #050609 80%)`,
      }}
    >
      <span
        className="absolute bottom-4 right-5 font-display text-[10px] tracking-[0.3em]"
        style={{ color: work.accent, opacity: 0.75 }}
      >
        {work.title}
      </span>
    </div>
  )
}

/**
 * Mounts one work's live scene inside a positioned parent.
 * - near the viewport → allocate the WebGL context
 * - actually visible → run the render loop and start the reveal
 * - hidden behind a full-screen overlay → stop rendering
 * In `detail` mode (the full-screen work view) it is always on and draggable.
 */
export function WorkSceneHost({ work, detail = false }: { work: Work; detail?: boolean }) {
  const tier = useAppStore((s) => s.tier)
  const reduced = useAppStore((s) => s.reduced)
  const paused = useAppStore(selectPaused)
  const q = quality[tier]
  const spec = scenes[work.id]
  const { ref, near, visible } = useViewportPresence<HTMLDivElement>()
  const { pointer, handlers } = useScenePointer(detail)

  useEffect(() => {
    if (visible || detail) pointer.revealed = true
  }, [visible, detail, pointer])

  // Raymarched scenes render below native resolution: their forms are soft anyway.
  const dpr: [number, number] = spec.heavy ? [q.marchScale, q.marchScale] : [1, Math.min(q.dprMax, 1.5)]

  return (
    <div ref={ref} data-scene className="absolute inset-0" {...handlers} onPointerCancel={handlers.onPointerUp}>
      {near || detail ? (
        <SceneCanvas
          active={detail || (visible && !paused)}
          fallback={<WorkFallback work={work} />}
          dpr={dpr}
          camera={spec.camera}
        >
          <spec.Stage
            pointer={pointer}
            reduced={reduced}
            detail={detail}
            count={Math.round((spec.particles ?? 0) * q.particles)}
          />
        </SceneCanvas>
      ) : (
        <WorkFallback work={work} />
      )}
    </div>
  )
}
