import { useFrame, useThree } from '@react-three/fiber'
import { useEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { NOISE } from '../../lib/glsl'
import { smoothstep } from '../../lib/math'
import { intro } from '../../store/app'
import { EXPOSURE, worldScroll } from './shared'

const VERT = /* glsl */ `
varying vec2 vUv;
void main() {
  vUv = uv;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
`

// Deep-space haze: domain-warped noise that slowly turns from blue to violet.
const FRAG = /* glsl */ `
uniform float uTime;
uniform float uShift;
uniform float uIntensity;
uniform float uAspect;
varying vec2 vUv;
${NOISE}

void main() {
  vec2 uv = (vUv - 0.5) * vec2(uAspect, 1.0);
  vec3 p = vec3(uv * 1.25, uTime * 0.02);
  vec2 warp = vec2(fbm3(p + 2.3), fbm3(p + 5.1));
  float n = fbm4(p + vec3(warp * 0.9, 0.0));
  float clouds = smoothstep(0.02, 0.62, n);
  float tint = smoothstep(-0.5, 0.6, n + uShift * 0.9 - 0.35);
  vec3 col = mix(vec3(0.04, 0.11, 0.24), vec3(0.20, 0.11, 0.36), tint);
  col += vec3(0.26, 0.36, 0.52) * smoothstep(0.4, 0.8, n) * 0.3;
    // A haze that hangs behind the installation and dissolves towards the edges.
    // Barely there at first: it is the universe journey that brings it to life.
  float falloff = smoothstep(1.0, 0.05, length(uv * vec2(0.95, 1.5)));
  gl_FragColor = vec4(col * clouds * falloff * uIntensity * ${EXPOSURE.toFixed(4)}, 1.0);
}
`

const FOV = 34

/** The far haze behind everything. It never gets closer, it only changes. */
export function NebulaBackdrop({ reduced }: { reduced: boolean }) {
  const mesh = useRef<THREE.Mesh>(null)
  const size = useThree((s) => s.size)

  const material = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: VERT,
        fragmentShader: FRAG,
        uniforms: {
          uTime: { value: 0 },
          uShift: { value: 0 },
          uIntensity: { value: 0.5 },
          uAspect: { value: 2.2 },
        },
        blending: THREE.AdditiveBlending,
        transparent: true,
        depthWrite: false,
      }),
    [],
  )

  useEffect(() => () => material.dispose(), [material])

  useFrame((state, delta) => {
    const m = mesh.current
    if (!m) return
    const u = material.uniforms
    if (!reduced) u.uTime.value += Math.min(delta, 0.05)

    const distance = 85
    const height = 2 * distance * Math.tan(THREE.MathUtils.degToRad(FOV / 2)) * 1.25
    const width = height * (size.width / Math.max(1, size.height)) * 1.25
    m.scale.set(width, height, 1)
    m.position.set(0, 0, state.camera.position.z - distance)
    u.uAspect.value = width / height

    // Barely there at first: it is the universe journey that brings the haze to life.
    const p = smoothstep(0, 1, worldScroll.universe)
    u.uShift.value = p
    u.uIntensity.value = (0.1 + 0.26 * p) * intro.sphere
  })

  return (
    <mesh ref={mesh} material={material} renderOrder={-1} frustumCulled={false}>
      <planeGeometry args={[1, 1]} />
    </mesh>
  )
}
