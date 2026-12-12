import { useFrame, useThree } from '@react-three/fiber'
import { useEffect } from 'react'
import * as THREE from 'three'
import { smoothstep } from '../../lib/math'
import { quality, type Tier } from '../../lib/device'
import { Effects } from '../Effects'
import { FirstFrame } from '../FirstFrame'
import { Studio } from '../Studio'
import { AdaptiveResolution } from './AdaptiveResolution'
import { CameraRig } from './CameraRig'
import { HeroParticles } from './HeroParticles'
import { HeroSculpture } from './HeroSculpture'
import { LightShafts } from './LightShafts'
import { NebulaBackdrop } from './NebulaBackdrop'
import { TitlePlane } from './TitlePlane'
import { Universe } from './Universe'
import { EXPOSURE, PALETTE, worldScroll } from './shared'

const BG_DEEP = new THREE.Color('#060913')
const BG_VIOLET = new THREE.Color('#0b0a1a')
const bg = new THREE.Color()

/** The world: hero installation and digital universe on one continuous camera. */
export function WorldScene({ tier, reduced, siteName }: { tier: Tier; reduced: boolean; siteName: string }) {
  const q = quality[tier]
  const scene = useThree((s) => s.scene)

  useEffect(() => {
    scene.environmentIntensity = EXPOSURE
  }, [scene])

  useFrame(() => {
    // The space itself changes as the journey goes deeper.
    const p = smoothstep(0, 1, worldScroll.universe)
    const fog = scene.fog as THREE.FogExp2 | null
    const background = scene.background as THREE.Color | null
    if (!fog || !background) return
    bg.lerpColors(PALETTE.void, BG_DEEP, smoothstep(0, 0.5, p))
    bg.lerp(BG_VIOLET, smoothstep(0.5, 1, p) * 0.7)
    background.copy(bg)
    fog.color.copy(bg)
    fog.density = 0.02 + 0.032 * smoothstep(0, 0.25, p)
  })

  return (
    <>
      <color attach="background" args={['#050609']} />
      <fogExp2 attach="fog" args={['#050609', 0.02]} />

      <Studio resolution={q.envRes} />
      <ambientLight intensity={0.25 * EXPOSURE} />
      <directionalLight position={[4, 6, 6]} intensity={1.2 * EXPOSURE} color="#dfe8ff" />

      <HeroSculpture tier={tier} reduced={reduced} />
      <HeroParticles count={Math.round(5200 * q.particles)} />
      <LightShafts count={q.shafts} reduced={reduced} />
      <TitlePlane word={siteName} res={tier === 'low' ? 2048 : 4096} />

      <Universe reduced={reduced} density={q.particles} />
      <NebulaBackdrop reduced={reduced} />

      <CameraRig reduced={reduced} />
      <Effects bloom={0.85} smaa={q.smaa} />
      <AdaptiveResolution />
      <FirstFrame />
    </>
  )
}
