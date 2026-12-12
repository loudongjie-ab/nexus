import { useFrame } from '@react-three/fiber'
import { useEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { smoothstep } from '../../lib/math'
import { intro } from '../../store/app'
import { EXPOSURE, worldScroll } from './shared'

type Spec = {
  from: [number, number, number]
  color: string
  intensity: number
  radius: number
  length: number
  dir: [number, number, number]
  seed: number
}

/** Apex position, direction and colour of each shaft of light. */
const SPECS: Spec[] = [
  { from: [-7, 6, -6], dir: [0.75, -0.63, 0.65], color: '#48c8ff', intensity: 0.026, radius: 2.9, length: 15, seed: 1 },
  { from: [7.5, 4, -5], dir: [-0.8, -0.42, 0.53], color: '#956bff', intensity: 0.023, radius: 2.7, length: 14, seed: 2 },
  { from: [-5, -6, 3], dir: [0.52, 0.63, -0.3], color: '#2f8fe0', intensity: 0.015, radius: 2.3, length: 12, seed: 3 },
  { from: [4, 7, 5], dir: [-0.42, -0.7, -0.2], color: '#dce4ee', intensity: 0.013, radius: 2.5, length: 13, seed: 4 },
  { from: [0, 4, -9], dir: [0.0, -0.42, 0.63], color: '#6f6bff', intensity: 0.022, radius: 3.1, length: 15, seed: 5 },
]

const VERT = /* glsl */ `
varying vec2 vUv;
varying vec3 vNormal;
varying vec3 vView;
void main() {
  vUv = uv;
  vec4 mv = modelViewMatrix * vec4(position, 1.0);
  vNormal = normalize(normalMatrix * normal);
  vView = -mv.xyz;
  gl_Position = projectionMatrix * mv;
}
`

const FRAG = /* glsl */ `
uniform vec3 uColor;
uniform float uTime;
uniform float uIntensity;
uniform float uSeed;
uniform float uFade;
varying vec2 vUv;
varying vec3 vNormal;
varying vec3 vView;

void main() {
  // A cone of light seen edge-on is thin, seen face-on it is dense.
  float facing = abs(dot(normalize(vNormal), normalize(vView)));
  float body = pow(facing, 3.2);
  // Bright at the source (the apex), dissolving towards the wide end.
  float along = pow(vUv.y, 1.7) * smoothstep(0.0, 0.18, vUv.y);
  float streaks = 0.78 + 0.22 * sin(vUv.x * 75.398 + uSeed * 9.0 + uTime * 0.25);
  float breathe = 0.82 + 0.18 * sin(uTime * 0.37 + uSeed * 5.0);
  float a = body * along * streaks * breathe * uIntensity * uFade;
  gl_FragColor = vec4(uColor * a, 1.0);
}
`

/**
 * Volumetric light faked with soft cones: blue and violet beams fall on the
 * installation from several directions and slowly breathe.
 */
export function LightShafts({ count, reduced }: { count: number; reduced: boolean }) {
  const group = useRef<THREE.Group>(null)

  const { geometry, shafts } = useMemo(() => {
    const geometry = new THREE.ConeGeometry(1, 1, 36, 1, true)
    const up = new THREE.Vector3(0, 1, 0)
    const shafts = SPECS.slice(0, count).map((spec) => {
      const dir = new THREE.Vector3(...spec.dir).normalize()
      const position = new THREE.Vector3(...spec.from).addScaledVector(dir, spec.length / 2)
      const quaternion = new THREE.Quaternion().setFromUnitVectors(up, dir)
      const material = new THREE.ShaderMaterial({
        vertexShader: VERT,
        fragmentShader: FRAG,
        uniforms: {
          uColor: { value: new THREE.Color(spec.color).multiplyScalar(EXPOSURE) },
          uTime: { value: 0 },
          uIntensity: { value: spec.intensity },
          uSeed: { value: spec.seed },
          uFade: { value: 0 },
        },
        blending: THREE.AdditiveBlending,
        transparent: true,
        depthWrite: false,
        side: THREE.DoubleSide,
      })
      return { position, quaternion, material, scale: [spec.radius, spec.length, spec.radius] as const }
    })
    return { geometry, shafts }
  }, [count])

  useEffect(
    () => () => {
      geometry.dispose()
      shafts.forEach((s) => s.material.dispose())
    },
    [geometry, shafts],
  )

  useFrame((_, delta) => {
    const fade = intro.sphere * (1 - smoothstep(0.05, 0.7, worldScroll.hero))
    for (const shaft of shafts) {
      if (!reduced) shaft.material.uniforms.uTime.value += Math.min(delta, 0.05)
      shaft.material.uniforms.uFade.value = fade
    }
  })

  return (
    <group ref={group}>
      {shafts.map((shaft, i) => (
        <mesh
          key={i}
          geometry={geometry}
          material={shaft.material}
          position={shaft.position}
          quaternion={shaft.quaternion}
          scale={shaft.scale}
          renderOrder={2}
        />
      ))}
    </group>
  )
}
