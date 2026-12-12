import { Environment } from '@react-three/drei'
import { useFrame, useThree } from '@react-three/fiber'
import { useEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { clamp, mulberry32 } from '../../lib/math'
import type { StageProps } from './common'

/**
 * WORK 04 — CHROME ARCHITECTURE
 * A plaza of mirror monoliths at night. Nothing in the scene is lit directly:
 * every surface is the reflection of a procedural skyline of light towers, so
 * the buildings texture each other. The camera circles; the cursor tilts it.
 */
const ENV_VERT = /* glsl */ `
varying vec3 vDir;
void main() {
  vDir = position;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
`

const ENV_FRAG = /* glsl */ `
uniform vec3 uSilver;
uniform vec3 uIon;
uniform vec3 uAurora;
varying vec3 vDir;

float tower(float lon, float centre, float width) {
  float d = abs(atan(sin(lon - centre), cos(lon - centre)));
  return smoothstep(width, 0.0, d);
}

void main() {
  vec3 d = normalize(vDir);
  float lon = atan(d.z, d.x);
  vec3 col = vec3(0.008, 0.01, 0.016);
  // a skyline of lit towers in every direction
  float towers = tower(lon, 0.4, 0.05) + tower(lon, 1.9, 0.035) + tower(lon, 3.6, 0.06)
               + tower(lon, 5.1, 0.03) + tower(lon, 2.8, 0.02);
  float heightMask = smoothstep(-0.25, 0.1, d.y) * smoothstep(0.95, 0.45, d.y);
  col += mix(uSilver, uIon, 0.4) * towers * heightMask * 3.0;
  // the horizon line
  col += mix(uAurora, uSilver, 0.5) * 1.3 * exp(-pow(d.y / 0.05, 2.0));
  // a dim ceiling and one hard key
  col += uSilver * 0.5 * exp(-pow(acos(clamp(d.y, -1.0, 1.0)) / 0.5, 2.0));
  col += vec3(1.0) * 6.0 * exp(-pow(acos(clamp(dot(d, normalize(vec3(0.6, 0.55, 0.6))), -1.0, 1.0)) / 0.09, 2.0));
  gl_FragColor = vec4(col, 1.0);
}
`

type Slab = { position: [number, number, number]; size: [number, number, number]; dark: boolean; seam: boolean }

/** Deterministic city plan with an empty plaza at its centre. */
function planCity(): Slab[] {
  const rnd = mulberry32(4096)
  const slabs: Slab[] = []
  for (let ix = -3; ix <= 3; ix++) {
    for (let iz = -2; iz <= 2; iz++) {
      if (Math.abs(ix) <= 0 && Math.abs(iz) <= 0) continue
      if (rnd() < 0.2) continue
      const ring = Math.min(1, Math.hypot(ix, iz) / 4)
      const height = 0.8 + Math.pow(rnd(), 1.6) * 3.8 * (1 - ring * 0.45)
      slabs.push({
        position: [ix * 0.95 + (rnd() - 0.5) * 0.35, height / 2 - 1.4, iz * 0.95 + (rnd() - 0.5) * 0.35],
        size: [0.32 + rnd() * 0.36, height, 0.32 + rnd() * 0.36],
        dark: rnd() < 0.3,
        seam: rnd() < 0.45,
      })
    }
  }
  return slabs
}

export function ChromeArchitectureStage({ pointer, reduced, detail }: StageProps) {
  const camera = useThree((s) => s.camera)
  const smooth = useRef({ x: 0.5, y: 0.5 })
  const slabs = useMemo(planCity, [])

  const resources = useMemo(() => {
    const box = new THREE.BoxGeometry(1, 1, 1)
    const chrome = new THREE.MeshStandardMaterial({ color: '#e6ecf4', metalness: 1, roughness: 0.06 })
    const chromeDark = new THREE.MeshStandardMaterial({ color: '#9fb0c8', metalness: 1, roughness: 0.24 })
    const seams = [
      new THREE.MeshBasicMaterial({ color: new THREE.Color('#dce4ee').multiplyScalar(1.6), toneMapped: false }),
      new THREE.MeshBasicMaterial({ color: new THREE.Color('#48c8ff').multiplyScalar(1.3), toneMapped: false }),
      new THREE.MeshBasicMaterial({ color: new THREE.Color('#956bff').multiplyScalar(1.3), toneMapped: false }),
    ]
    const grid = new THREE.GridHelper(34, 34, '#39445c', '#1a2130')
    const material = grid.material as THREE.LineBasicMaterial
    material.transparent = true
    material.opacity = 0.42
    material.depthWrite = false
    const env = {
      uSilver: { value: new THREE.Color('#dce4ee') },
      uIon: { value: new THREE.Color('#48c8ff') },
      uAurora: { value: new THREE.Color('#956bff') },
    }
    const dispose = () => {
      box.dispose()
      chrome.dispose()
      chromeDark.dispose()
      seams.forEach((m) => m.dispose())
      grid.geometry.dispose()
      material.dispose()
    }
    return { box, chrome, chromeDark, seams, grid, env, dispose }
  }, [])

  useEffect(() => () => resources.dispose(), [resources])

  useFrame((state, delta) => {
    const p = pointer
    const dt = Math.min(delta, 0.05)
    const k = reduced ? 1 : Math.min(1, dt * 4)
    smooth.current.x += (p.x - smooth.current.x) * k
    smooth.current.y += (p.y - smooth.current.y) * k

    const time = reduced ? 0 : state.clock.elapsedTime * (detail ? 0.6 : 1)
    const angle = time * 0.045 + p.orbitY
    const tilt = reduced ? 0 : (smooth.current.y - 0.5) * 1.6 + p.orbitX
    const radius = detail ? 8.0 : 9.0
    const lean = clamp(tilt, -0.9, 0.9)
    camera.position.set(Math.sin(angle) * radius, 1.1 + lean * 2.6, Math.cos(angle) * radius)
    camera.lookAt(0, 0.5 - lean * 0.9, 0)
  })

  return (
    <>
      <fogExp2 attach="fog" args={['#050609', 0.075]} />
      <Environment resolution={128} frames={1}>
        <mesh scale={40}>
          <sphereGeometry args={[1, 48, 32]} />
          <shaderMaterial vertexShader={ENV_VERT} fragmentShader={ENV_FRAG} uniforms={resources.env} side={THREE.BackSide} />
        </mesh>
      </Environment>

      <primitive object={resources.grid} position={[0, -1.4, 0]} />

      {slabs.map((slab, i) => (
        <group key={i} position={slab.position}>
          <mesh geometry={resources.box} material={slab.dark ? resources.chromeDark : resources.chrome} scale={slab.size} />
          {/* a luminous seam running up one edge */}
          {slab.seam && (
            <mesh
              geometry={resources.box}
              material={resources.seams[i % 3]}
              position={[slab.size[0] * 0.5, 0, slab.size[2] * 0.5]}
              scale={[0.014, slab.size[1] * 0.86, 0.014]}
            />
          )}
        </group>
      ))}
    </>
  )
}
