import { Canvas, invalidate } from '@react-three/fiber'
import { useGSAP } from '@gsap/react'
import { useEffect, useMemo, useRef, useState } from 'react'
import { selectPaused, useAppStore } from '../../store/app'
import { quality } from '../../lib/device'
import { ScrollTrigger } from '../../lib/gsap'
import { SceneBoundary } from '../../components/SceneBoundary'
import { WorldScene } from './WorldScene'
import { worldScroll } from './shared'

const FOV = 34
const CAMERA_Z = 10.6

/** Shown when WebGL is missing or a scene fails: the page stays complete and readable. */
export function StaticBackdrop() {
  return (
    <div className="absolute inset-0 overflow-hidden" aria-hidden>
      <div
        className="absolute left-1/2 top-[58%] aspect-square w-[46vmin] -translate-x-1/2 -translate-y-1/2 rounded-full"
        style={{
          background:
            'radial-gradient(circle at 32% 26%, rgba(220,228,238,0.34), rgba(72,200,255,0.12) 28%, rgba(10,13,20,0.95) 58%, #050609 74%)',
          boxShadow:
            '-3rem -2rem 7rem rgba(72,200,255,0.12), 3rem 2rem 7rem rgba(149,107,255,0.12), inset -1.5rem -2rem 4rem rgba(0,0,0,0.7)',
        }}
      />
      <div
        className="absolute inset-0"
        style={{
          background:
            'radial-gradient(60% 40% at 18% 24%, rgba(72,200,255,0.06), transparent 70%), radial-gradient(55% 40% at 84% 70%, rgba(149,107,255,0.07), transparent 70%)',
        }}
      />
    </div>
  )
}

/**
 * The persistent WebGL canvas behind the page: hero and digital universe.
 * It only renders while it can be seen.
 */
export function WorldCanvas() {
  const webgl = useAppStore((s) => s.webgl)
  const failed = useAppStore((s) => s.worldFailed)
  const setFailed = useAppStore((s) => s.setWorldFailed)
  const tier = useAppStore((s) => s.tier)
  const reduced = useAppStore((s) => s.reduced)
  const paused = useAppStore(selectPaused)
  const [covered, setCovered] = useState(false)
  const wrap = useRef<HTMLDivElement>(null)
  const coveredRef = useRef(false)
  const q = quality[tier]

  useGSAP(() => {
    ScrollTrigger.create({
      trigger: '#home',
      start: 'top top',
      end: 'bottom top',
      onUpdate: (self) => {
        worldScroll.hero = self.progress
      },
    })
    ScrollTrigger.create({
      trigger: '#universe',
      start: 'top top',
      end: 'bottom bottom',
      onUpdate: (self) => {
        worldScroll.universe = self.progress
      },
    })
    ScrollTrigger.create({
      trigger: '#works',
      start: 'top bottom',
      end: 'top top',
      onUpdate: (self) => {
        worldScroll.cover = self.progress
        if (wrap.current) wrap.current.style.opacity = String(1 - self.progress)
        const done = self.progress >= 1
        if (done !== coveredRef.current) {
          coveredRef.current = done
          setCovered(done)
        }
      },
    })
  })

  // With reduced motion nothing animates: render a frame only when the page moves.
  const frameloop = paused || covered ? 'never' : reduced ? 'demand' : 'always'
  useEffect(() => {
    if (frameloop !== 'demand') return
    const render = () => invalidate()
    render()
    window.addEventListener('scroll', render, { passive: true })
    window.addEventListener('resize', render)
    return () => {
      window.removeEventListener('scroll', render)
      window.removeEventListener('resize', render)
    }
  }, [frameloop])

  // The opening sets the world's final state outside React (see `intro`), so on
  // demand nothing would ever draw it. Repaint once that state has been reached.
  const phase = useAppStore((s) => s.phase)
  useEffect(() => {
    if (frameloop === 'demand' && phase === 'ready') invalidate()
  }, [frameloop, phase])

  const gl = useMemo<WebGLContextAttributes>(
    () => ({
      antialias: !q.smaa,
      alpha: false,
      stencil: false,
      powerPreference: 'high-performance',
    }),
    [q.smaa],
  )

  const active = webgl && !failed

  return (
    <div ref={wrap} className="fixed inset-0 z-0" aria-hidden data-world>
      {active ? (
        <SceneBoundary fallback={<StaticBackdrop />} onError={setFailed}>
          <Canvas
            dpr={[q.dprMin, q.dprMax]}
            frameloop={frameloop}
            gl={gl}
            camera={{ fov: FOV, near: 0.1, far: 140, position: [0, 0, CAMERA_Z] }}
            onCreated={({ gl, invalidate: render }) => {
              gl.transmissionResolutionScale = q.transmissionScale
              if (reduced) render()
              // A lost context would leave a blank canvas behind the whole page.
              gl.domElement.addEventListener('webglcontextlost', setFailed)
            }}
            style={{ position: 'absolute', inset: 0 }}
          >
            <WorldScene tier={tier} reduced={reduced} siteName="NEXUS" />
          </Canvas>
        </SceneBoundary>
      ) : (
        <StaticBackdrop />
      )}
    </div>
  )
}

export { CAMERA_Z, FOV }
