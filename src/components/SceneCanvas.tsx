import { Canvas, invalidate } from '@react-three/fiber'
import { useEffect, useMemo, useState, type ReactNode } from 'react'
import { useAppStore } from '../store/app'
import { SceneBoundary } from './SceneBoundary'

type SceneCanvasProps = {
  /** Render continuously. When false the loop stops entirely and costs nothing. */
  active: boolean
  /** Shown instead of the scene when WebGL is unavailable or the scene fails. */
  fallback: ReactNode
  /** Called once if the scene fails and the fallback takes over. */
  onError?: () => void
  dpr?: [number, number]
  camera?: { position: [number, number, number]; fov: number }
  className?: string
  children: ReactNode
}

/**
 * One self-contained WebGL canvas: covers, the full-screen work view and the
 * laboratory each own one. Unmounting it releases the context.
 */
export function SceneCanvas({ active, fallback, onError, dpr = [1, 1.5], camera, className, children }: SceneCanvasProps) {
  const webgl = useAppStore((s) => s.webgl)
  const [failed, setFailed] = useState(false)

  // R3F does not wake a loop that was stopped, so nudge it when work resumes.
  useEffect(() => {
    if (active) invalidate()
  }, [active])

  const gl = useMemo<WebGLContextAttributes>(
    () => ({ antialias: true, alpha: true, powerPreference: 'high-performance', stencil: false }),
    [],
  )

  // Never ask for a context the browser said it cannot provide.
  if (!webgl || failed) return <>{fallback}</>

  // A lost context (GPU reset, driver crash, too many contexts) leaves the browser
  // painting the canvas blank. The fallback is the honest picture from then on.
  const fail = () => {
    setFailed(true)
    onError?.()
  }

  return (
    <SceneBoundary fallback={fallback} onError={fail}>
      <Canvas
        dpr={dpr}
        frameloop={active ? 'always' : 'never'}
        gl={gl}
        camera={camera}
        className={`scene-canvas ${className ?? ''}`}
        onCreated={({ gl: renderer }) => renderer.domElement.addEventListener('webglcontextlost', fail)}
      >
        {children}
      </Canvas>
    </SceneBoundary>
  )
}
