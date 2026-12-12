import { useFrame, useThree } from '@react-three/fiber'
import { useEffect, useRef } from 'react'
import { useAppStore } from '../store/app'

/** Warms up the shaders during the loading screen and reports the first drawn frame. */
export function FirstFrame() {
  const gl = useThree((s) => s.gl)
  const scene = useThree((s) => s.scene)
  const camera = useThree((s) => s.camera)
  const done = useRef(false)

  useEffect(() => {
    // Shader compilation is the slowest part of the first frame; start it in the background.
    gl.compileAsync?.(scene, camera)?.catch(() => {})
  }, [gl, scene, camera])

  useFrame(() => {
    if (done.current) return
    done.current = true
    useAppStore.getState().setWorldReady()
  })

  return null
}
