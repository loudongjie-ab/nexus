import { useFrame, useThree } from '@react-three/fiber'
import { useEffect, useMemo } from 'react'
import * as THREE from 'three'
import { NOISE, QUAD_VERT } from '../../lib/glsl'
import { clamp } from '../../lib/math'
import type { ScenePointer } from '../../lib/scenePointer'

/** Uniforms every cover shader receives. */
export function createCoverUniforms(extra: Record<string, THREE.IUniform> = {}) {
  return {
    uTime: { value: 0 },
    uResolution: { value: new THREE.Vector2(1, 1) },
    uAspect: { value: 1 },
    /** Smoothed cursor position in UV space. */
    uMouse: { value: new THREE.Vector2(0.5, 0.5) },
    /** 0 → 1 while the cursor is over the scene. */
    uHover: { value: 0 },
    /** 0 → 1 as the cover scrolls into view. */
    uReveal: { value: 0 },
    /** 0 = cover, 1 = full-screen work view. */
    uDetail: { value: 0 },
    ...extra,
  }
}

export type CoverUniforms = ReturnType<typeof createCoverUniforms>

/** Shared declarations prepended to every cover fragment shader. */
export const COVER_HEAD = /* glsl */ `
uniform float uTime;
uniform vec2 uResolution;
uniform float uAspect;
uniform vec2 uMouse;
uniform float uHover;
uniform float uReveal;
uniform float uDetail;
varying vec2 vUv;
${NOISE}

// UV centred on the middle of the frame, corrected for the aspect ratio.
vec2 screenUV() { return (vUv - 0.5) * vec2(uAspect, 1.0); }
vec2 mouseUV() { return (uMouse - 0.5) * vec2(uAspect, 1.0); }
float vignette(float strength, float radius) {
  return 1.0 - strength * smoothstep(radius * 0.35, radius, length(screenUV()));
}

// Cover → full-screen: multiply time-based detail by this so a big frame stays calm.
#define DETAIL uDetail
`

type FrameProps = StageProps & {
  uniforms: CoverUniforms
  /** Called every frame after the shared uniforms are updated. */
  onUpdate?: (dt: number) => void
}

/**
 * Drives the shared uniforms of a full-screen shader scene: time, resolution,
 * smoothed cursor and reveal. The fragment shader only has to describe the art.
 */
export function useCoverFrame({ uniforms, pointer, reduced, detail, onUpdate }: FrameProps) {
  const gl = useThree((s) => s.gl)
  const size = useThree((s) => s.size)

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.05)
    if (!reduced) uniforms.uTime.value += dt
    const k = reduced ? 1 : Math.min(1, dt * 5)
    const p = pointer
    const mouse = uniforms.uMouse.value as THREE.Vector2
    mouse.x += (clamp(p.x, -0.2, 1.2) - mouse.x) * k
    mouse.y += (clamp(p.y, -0.2, 1.2) - mouse.y) * k
    uniforms.uHover.value += ((p.inside ? 1 : 0) - uniforms.uHover.value) * k
    uniforms.uReveal.value += ((reduced ? 1 : p.revealed ? 1 : 0) - uniforms.uReveal.value) * Math.min(1, dt * 2.2)
    uniforms.uDetail.value = detail ? 1 : 0

    const dpr = gl.getPixelRatio()
    uniforms.uResolution.value.set(Math.max(1, Math.round(size.width * dpr)), Math.max(1, Math.round(size.height * dpr)))
    uniforms.uAspect.value = size.width / Math.max(1, size.height)
    onUpdate?.(dt)
  })
}

/** What every work scene receives from its host. */
export type StageProps = {
  /** Live pointer state of the host, in its UV space. */
  pointer: ScenePointer
  reduced: boolean
  /** False on a cover, true in the full-screen work view. */
  detail: boolean
}

/** A full-screen shader scene. Pair with `useCoverFrame`. */
export function ShaderCover({ fragment, uniforms }: { fragment: string; uniforms: CoverUniforms }) {
  const material = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: QUAD_VERT,
        fragmentShader: `${COVER_HEAD}\n${fragment}`,
        uniforms,
        depthTest: false,
        depthWrite: false,
      }),
    [fragment, uniforms],
  )
  useEffect(() => () => material.dispose(), [material])

  return (
    <mesh material={material} frustumCulled={false}>
      <planeGeometry args={[2, 2]} />
    </mesh>
  )
}
