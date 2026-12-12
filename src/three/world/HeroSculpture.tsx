import { useFrame } from '@react-three/fiber'
import { useEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { smoothstep } from '../../lib/math'
import { pointer } from '../../lib/pointer'
import { intro } from '../../store/app'
import { createLiquidMaterial, type NoiseParams } from '../LiquidMaterial'
import { PITCH_LIMIT, SPHERE_Y, heroDrag, worldScroll } from './shared'

const easeOutExpo = (t: number) => (t >= 1 ? 1 : 1 - Math.pow(2, -10 * t))

/** Sphere detail by device tier: the deformation is evaluated per vertex. */
const DETAIL: Record<string, [number, number]> = {
  high: [168, 126],
  medium: [136, 102],
  low: [100, 75],
}

/**
 * Portrait screens. There the supporting text runs across the full width, so
 * the installation cannot sit low in the middle: it hangs smaller, between
 * the headline and that text. Both fade out as the viewport widens.
 */
const PORTRAIT_RISE = 0.65
const PORTRAIT_SCALE = 0.7

/** Slow, broad, liquid folds: nothing crumpled, nothing hurried. */
const HERO_LOOK: NoiseParams = {
  amp: 0.17,
  freq: 0.9,
  flow: 0.42,
  glow: 0.9,
  metalness: 0.55,
  roughness: 0.08,
  transmit: 0.74,
}

type Props = {
  tier: string
  reduced: boolean
}

/**
 * The installation: a sphere of liquid metal that breathes, reflects the room,
 * refracts whatever passes behind it and carries light inside its skin.
 */
export function HeroSculpture({ tier, reduced }: Props) {
  const liquid = useMemo(() => {
    const created = createLiquidMaterial({ a: '#48c8ff', b: '#956bff' })
    created.apply(HERO_LOOK)
    return created
  }, [])
  const group = useRef<THREE.Group>(null)
  const mesh = useRef<THREE.Group>(null)
  const core = useRef<THREE.Mesh>(null)
  const pulse = useRef(0)
  const world = useMemo(() => new THREE.Vector3(), [])

  useEffect(
    () => () => {
      liquid.material.dispose()
      liquid.core.dispose()
    },
    [liquid],
  )

  useFrame((state, delta) => {
    const g = group.current
    const m = mesh.current
    if (!g || !m) return
    const dt = Math.min(delta, 0.05)
    const u = liquid.uniforms
    if (!reduced) {
      u.uTime.value += dt
      // the core turns against the skin, so the light inside drifts the other way
      if (core.current) core.current.rotation.y -= dt * 0.045
    }
    const h = worldScroll.hero
    const portrait = 1 - smoothstep(0.7, 1.05, state.viewport.aspect)
    // Reduced motion: the installation dims as the hero leaves, but stays where it is.
    const travel = reduced ? 0 : h
    u.uReveal.value = intro.sphere * (1 - smoothstep(0.3, 0.88, h))
    g.position.z = -travel * 7
    g.position.y = SPHERE_Y + portrait * PORTRAIT_RISE - travel * 0.6
    m.scale.setScalar(
      (0.55 + 0.45 * easeOutExpo(intro.sphere)) * (1 - 0.4 * travel) * (1 - portrait * (1 - PORTRAIT_SCALE)),
    )

    // ---- idle rotation plus drag with inertia ------------------------------
    if (!reduced) m.rotation.y += dt * 0.07
    const drag = heroDrag
    if (!drag.active) {
      drag.x += drag.vx
      drag.y += drag.vy
      // the tilt stops dead at its limits, so the next drag responds at once
      if (Math.abs(drag.x) > PITCH_LIMIT) {
        drag.x = Math.sign(drag.x) * PITCH_LIMIT
        drag.vx = 0
      }
      drag.vx *= 0.94
      drag.vy *= 0.94
    }
    g.rotation.y = drag.y
    g.rotation.x = THREE.MathUtils.clamp(drag.x, -PITCH_LIMIT, PITCH_LIMIT)

    // ---- the body wakes up a little while the cursor is close --------------
    let target = 0
    if (pointer.active && !pointer.touch && !reduced) {
      g.getWorldPosition(world).project(state.camera)
      const aspect = state.size.width / Math.max(1, state.size.height)
      const distance = Math.hypot((pointer.x - world.x) * aspect, pointer.y - world.y)
      target = smoothstep(0.5, 0.05, distance)
    }
    pulse.current += (target - pulse.current) * Math.min(1, dt * 4)
    u.uPulse.value = pulse.current
  })

  const [width, height] = DETAIL[tier] ?? DETAIL.high

  return (
    <group ref={group}>
      <group ref={mesh}>
        <mesh material={liquid.material}>
          <sphereGeometry args={[1.5, width, height]} />
        </mesh>
        {/* the light itself, seen only through the skin */}
        <mesh ref={core} material={liquid.core}>
          <sphereGeometry args={[1.22, 96, 72]} />
        </mesh>
      </group>
    </group>
  )
}
