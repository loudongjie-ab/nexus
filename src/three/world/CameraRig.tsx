import { useFrame, useThree } from '@react-three/fiber'
import { useMemo } from 'react'
import * as THREE from 'three'
import { damp, lerp, smoothstep } from '../../lib/math'
import { pointer } from '../../lib/pointer'
import { worldScroll, pathAt } from './shared'

/**
 * One continuous camera: it holds still for the hero, then travels along a
 * weaving path through the digital universe as the page scrolls.
 */
export function CameraRig({ reduced }: { reduced: boolean }) {
  const camera = useThree((s) => s.camera)
  const s = useMemo(
    () => ({
      p: 0,
      path: new THREE.Vector3(),
      ahead: new THREE.Vector3(),
      look: new THREE.Vector3(),
      lookSmooth: new THREE.Vector3(),
    }),
    [],
  )

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.05)
    // With reduced motion the camera never travels: the journey is exactly the
    // movement the visitor asked to do without. Scrolling only crosses content over the still hero.
    const h = reduced ? 0 : worldScroll.hero
    // The journey lags the scrollbar slightly: motion carries inertia.
    s.p = reduced ? 0 : damp(s.p, worldScroll.universe, 4.2, dt)
    const p = s.p
    pathAt(p, s.path)
    pathAt(Math.min(1, p + 0.045), s.ahead)
    const env = smoothstep(0, 0.1, p)

    const mx = reduced || !pointer.active || pointer.touch ? 0 : pointer.x
    const my = reduced || !pointer.active || pointer.touch ? 0 : pointer.y

    // Spatial parallax: the camera leans with the pointer while looking slightly the other way.
    const wantX = s.path.x + mx * lerp(0.6, 0.22, env)
    const wantY = s.path.y + my * lerp(0.42, 0.16, env) + h * 0.5
    const wantZ = s.path.z + h * 0.8
    const k = reduced ? 1 : Math.min(1, dt * 4.5)
    camera.position.x += (wantX - camera.position.x) * k
    camera.position.y += (wantY - camera.position.y) * k
    camera.position.z += (wantZ - camera.position.z) * k

    s.look.set(
      lerp(-mx * 0.35, s.ahead.x - mx * 0.12, env),
      lerp(-my * 0.25, s.ahead.y - my * 0.08, env),
      lerp(0, s.path.z - 7, env),
    )
    if (reduced) s.lookSmooth.copy(s.look)
    else s.lookSmooth.lerp(s.look, k)
    camera.lookAt(s.lookSmooth)

    // A little banking through the curves.
    camera.rotation.z += Math.sin(p * 6.0 + 0.3) * 0.05 * env
  })

  return null
}
