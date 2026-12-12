import { useFrame, useThree } from '@react-three/fiber'
import { useEffect, useMemo, useRef, useState } from 'react'
import * as THREE from 'three'
import { labDefaults, lightRigs, particleRange, schemeColors, type LightSpec, type Shape } from '../../data/lab'
import { clamp, damp, mulberry32 } from '../../lib/math'
import { gsap } from '../../lib/gsap'
import type { ScenePointer } from '../../lib/scenePointer'
import { resolveNoise, useLabStore } from '../../store/lab'
import { Effects } from '../Effects'
import { createLiquidMaterial, type LiquidMaterial, type NoiseParams } from '../LiquidMaterial'
import { Studio } from '../Studio'
import { EXPOSURE } from '../world/shared'

/** Camera state shared with the zoom buttons, which live in the DOM. */
export const labView = { zoom: 1, target: 1 }
const CAMERA_Z = 6.6

/* --------------------------------------------------------------- geometry */

function shellGeometry(shape: Shape): THREE.BufferGeometry {
  switch (shape) {
    case 'torus':
      return new THREE.TorusGeometry(1.05, 0.5, 110, 220)
    case 'icosahedron':
      // detail 2 keeps the original faces readable while giving the
      // displacement enough vertices to bend each one
      return new THREE.IcosahedronGeometry(1.5, 2)
    case 'blob':
      return new THREE.SphereGeometry(1.2, 150, 110)
    default:
      return new THREE.SphereGeometry(1.5, 150, 110)
  }
}

/** The glowing body inside each skin, sized to stay within its deepest fold. */
function coreGeometry(shape: Shape): THREE.BufferGeometry {
  switch (shape) {
    case 'torus':
      return new THREE.TorusGeometry(1.05, 0.26, 32, 120)
    case 'icosahedron':
      return new THREE.SphereGeometry(1.08, 48, 32)
    case 'blob':
      return new THREE.SphereGeometry(0.6, 48, 32)
    default:
      return new THREE.SphereGeometry(1.22, 64, 48)
  }
}

const SHAPE_KIND: Record<Shape, number> = { sphere: 0, torus: 1, icosahedron: 2, blob: 0 }

/* -------------------------------------------------------------- sculpture */

function LabSculpture({ liquid, pointer, reduced }: { liquid: LiquidMaterial; pointer: ScenePointer; reduced: boolean }) {
  const shape = useLabStore((s) => s.shape)
  const [shown, setShown] = useState(shape)
  const swap = useRef<gsap.core.Timeline | null>(null)
  const scale = useRef(1)
  const spin = useRef(0)
  const group = useRef<THREE.Group>(null)
  const core = useRef<THREE.Mesh>(null)
  const colors = useMemo(() => ({ a: new THREE.Color(), b: new THREE.Color() }), [])

  const geometry = useMemo(
    () => ({ shell: shellGeometry(shown), core: coreGeometry(shown) }),
    [shown],
  )

  useEffect(
    () => () => {
      geometry.shell.dispose()
      geometry.core.dispose()
    },
    [geometry],
  )
  useEffect(
    () => () => {
      swap.current?.kill()
    },
    [],
  )

  // Changing shape: the body collapses, the new geometry takes its place, it
  // grows back. The swap itself is never visible.
  useEffect(() => {
    if (shape === shown) return
    if (reduced) {
      setShown(shape)
      return
    }
    swap.current?.kill()
    const o = { s: scale.current }
    swap.current = gsap
      .timeline()
      .to(o, { s: 0.001, duration: 0.24, ease: 'power3.in', onUpdate: () => (scale.current = o.s) })
      .add(() => setShown(shape))
      .to(o, { s: 1, duration: 0.75, ease: 'expo.out', onUpdate: () => (scale.current = o.s) })
    // `shown` is deliberately not a dependency: its update must not cancel the grow phase.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [shape, reduced])

  useFrame((_, delta) => {
    const g = group.current
    if (!g) return
    const dt = Math.min(delta, 0.05)
    const s = useLabStore.getState()
    const u = liquid.uniforms
    if (!reduced) u.uTime.value += dt * s.speed

    // Every parameter is eased, so switching presets melts instead of snapping.
    const noise: NoiseParams = resolveNoise(s, shown)
    const rig = lightRigs[s.light]
    u.uAmp.value = damp(u.uAmp.value, noise.amp, 6, dt)
    u.uFreq.value = damp(u.uFreq.value, noise.freq, 6, dt)
    u.uFlow.value = damp(u.uFlow.value, noise.flow, 6, dt)
    u.uGlow.value = damp(u.uGlow.value, noise.glow * rig.glow, 6, dt)
    u.uTransmit.value = damp(u.uTransmit.value, noise.transmit, 6, dt)
    liquid.material.metalness = damp(liquid.material.metalness, noise.metalness, 6, dt)
    liquid.material.roughness = damp(liquid.material.roughness, noise.roughness, 6, dt)

    const scheme = schemeColors[s.scheme]
    const k = Math.min(1, dt * 5)
    u.uColorA.value.lerp(colors.a.set(scheme.a), k)
    u.uColorB.value.lerp(colors.b.set(scheme.b), k)
    u.uRainbow.value = damp(u.uRainbow.value, scheme.rainbow, 4, dt)
    liquid.material.iridescence = damp(liquid.material.iridescence, scheme.iridescence, 4, dt)

    u.uShape.value = SHAPE_KIND[shown]
    u.uTorusR.value = 1.05
    u.uReveal.value = 1
    u.uPulse.value = pointer.inside ? 1 : 0

    // idle spin plus whatever the visitor has dragged, settled with a little inertia
    if (!reduced) spin.current += dt * 0.12 * s.speed
    g.rotation.y = damp(g.rotation.y, spin.current + pointer.orbitY, 7, dt)
    g.rotation.x = damp(g.rotation.x, clamp(pointer.orbitX, -1.3, 1.3), 7, dt)
    if (core.current && !reduced) core.current.rotation.y -= dt * 0.06 * s.speed
    g.scale.setScalar(scale.current)
  })

  return (
    <group ref={group}>
      <mesh geometry={geometry.shell} material={liquid.material} />
      <mesh ref={core} geometry={geometry.core} material={liquid.core} />
    </group>
  )
}

/* -------------------------------------------------------------- particles */

const MAX = particleRange.max

const PARTICLE_VERT = /* glsl */ `
attribute float aRadius;
attribute float aAngle;
attribute float aY;
attribute float aSeed;
attribute float aSize;
uniform float uTime;
uniform float uPixelRatio;
uniform vec2 uMouse;
uniform float uAspect;
varying float vAlpha;
varying float vMix;

void main() {
  // inner particles orbit faster than outer ones
  float a = aAngle + uTime * (0.22 / aRadius) * (0.6 + aSeed * 0.8);
  vec3 p = vec3(cos(a) * aRadius, aY + sin(uTime * 0.4 + aSeed * 30.0) * 0.12, sin(a) * aRadius);

  vec4 mv = modelViewMatrix * vec4(p, 1.0);
  vec4 clip = projectionMatrix * mv;
  vec2 ndc = clip.xy / max(clip.w, 0.001);
  vec2 away = (ndc - uMouse) * vec2(uAspect, 1.0);
  float push = smoothstep(0.3, 0.0, length(away));
  mv.xy += normalize(away + 0.0001) * push * (0.2 + 0.25 * aSeed);
  gl_Position = projectionMatrix * mv;

  gl_PointSize = clamp(aSize * uPixelRatio * (19.0 / max(-mv.z, 0.1)), 1.0, 5.0 * uPixelRatio);
  vAlpha = 0.42 + 0.38 * sin(uTime * (0.8 + aSeed * 2.0) + aSeed * 50.0);
  vMix = aSeed;
}
`

const PARTICLE_FRAG = /* glsl */ `
uniform vec3 uColorA;
uniform vec3 uColorB;
varying float vAlpha;
varying float vMix;
void main() {
  vec2 c = gl_PointCoord - 0.5;
  float d = length(c);
  if (d > 0.5) discard;
  float a = smoothstep(0.5, 0.05, d);
  gl_FragColor = vec4(mix(uColorA, uColorB, vMix) * a * vAlpha, 1.0);
}
`

function buildParticles() {
  const rnd = mulberry32(909)
  const radius = new Float32Array(MAX)
  const angle = new Float32Array(MAX)
  const y = new Float32Array(MAX)
  const seed = new Float32Array(MAX)
  const size = new Float32Array(MAX)
  for (let i = 0; i < MAX; i++) {
    radius[i] = 2.5 + 3.4 * Math.pow(rnd(), 0.75)
    angle[i] = rnd() * Math.PI * 2
    // a disc that thickens towards the outside
    y[i] = (rnd() + rnd() + rnd() - 1.5) * (0.25 + radius[i] * 0.1)
    seed[i] = rnd()
    size[i] = 0.6 + Math.pow(rnd(), 2) * 2.2
  }
  const geometry = new THREE.BufferGeometry()
  // three needs a position attribute to know how many vertices there are
  geometry.setAttribute('position', new THREE.BufferAttribute(new Float32Array(MAX * 3), 3))
  geometry.setAttribute('aRadius', new THREE.BufferAttribute(radius, 1))
  geometry.setAttribute('aAngle', new THREE.BufferAttribute(angle, 1))
  geometry.setAttribute('aY', new THREE.BufferAttribute(y, 1))
  geometry.setAttribute('aSeed', new THREE.BufferAttribute(seed, 1))
  geometry.setAttribute('aSize', new THREE.BufferAttribute(size, 1))
  geometry.setDrawRange(0, labDefaults.particles)
  return geometry
}

type ActorProps = { liquid: LiquidMaterial; pointer: ScenePointer; reduced: boolean }

/**
 * The particle slider is a draw range: moving it changes the scene on the very
 * next frame. The particles share the sculpture's clock and palette.
 */
function LabParticles({ liquid, pointer, reduced }: ActorProps) {
  const gl = useThree((s) => s.gl)
  const size = useThree((s) => s.size)
  const geometry = useMemo(buildParticles, [])
  const material = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: PARTICLE_VERT,
        fragmentShader: PARTICLE_FRAG,
        uniforms: {
          uTime: liquid.uniforms.uTime,
          uColorA: liquid.uniforms.uColorA,
          uColorB: liquid.uniforms.uColorB,
          uPixelRatio: { value: 1 },
          uMouse: { value: new THREE.Vector2(0, -4) },
          uAspect: { value: 1 },
        },
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        transparent: false,
      }),
    [liquid],
  )

  useEffect(
    () => () => {
      geometry.dispose()
      material.dispose()
    },
    [geometry, material],
  )

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.05)
    const count = useLabStore.getState().particles
    if (geometry.drawRange.count !== count) geometry.setDrawRange(0, count)

    const u = material.uniforms
    u.uPixelRatio.value = gl.getPixelRatio()
    u.uAspect.value = size.width / Math.max(1, size.height)
    const mouse = u.uMouse.value as THREE.Vector2
    const inside = pointer.inside && !reduced
    const tx = inside ? clamp(pointer.x, 0, 1) * 2 - 1 : 0
    const ty = inside ? clamp(pointer.y, 0, 1) * 2 - 1 : -4
    const k = Math.min(1, dt * 5)
    mouse.x += (tx - mouse.x) * k
    mouse.y += (ty - mouse.y) * k
  })

  return <points geometry={geometry} material={material} frustumCulled={false} />
}

/* ----------------------------------------------------------------- lights */

const LIGHT_COLOR = new THREE.Color()
const LIGHT_POS = new THREE.Vector3()
const ORBIT_COLOR = new THREE.Color()

const easeLight = (light: THREE.DirectionalLight | null, spec: LightSpec, k: number) => {
  if (!light) return
  light.color.lerp(LIGHT_COLOR.set(spec.color), k)
  light.intensity += (spec.intensity * EXPOSURE - light.intensity) * k
  light.position.lerp(LIGHT_POS.set(...spec.position), k)
}

/** Three real lights and the environment, eased between rigs. PRISM ORBIT moves them. */
function LabLights() {
  const scene = useThree((s) => s.scene)
  const key = useRef<THREE.DirectionalLight>(null)
  const fill = useRef<THREE.DirectionalLight>(null)
  const rim = useRef<THREE.DirectionalLight>(null)
  const ambient = useRef<THREE.AmbientLight>(null)
  const orbit = useMemo(
    () => ({ key: { ...lightRigs.prism.key }, fill: { ...lightRigs.prism.fill }, rim: { ...lightRigs.prism.rim } }),
    [],
  )

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05)
    const s = useLabStore.getState()
    const rig = lightRigs[s.light]
    const k = Math.min(1, dt * 4)
    let { key: keySpec, fill: fillSpec, rim: rimSpec } = rig

    if (rig.orbit) {
      const t = state.clock.elapsedTime * s.speed
      const hue = (t * 0.07) % 1
      const ring = (phase: number, radius: number, height: number): [number, number, number] => [
        Math.cos(t * 0.5 + phase) * radius,
        height,
        Math.sin(t * 0.5 + phase) * radius,
      ]
      orbit.key.position = ring(0, 5, 3)
      orbit.fill.position = ring(2.094, 5, 0)
      orbit.rim.position = ring(4.188, 4, -4)
      orbit.key.color = `#${ORBIT_COLOR.setHSL(hue, 0.85, 0.6).getHexString()}`
      orbit.fill.color = `#${ORBIT_COLOR.setHSL((hue + 0.33) % 1, 0.85, 0.6).getHexString()}`
      orbit.rim.color = `#${ORBIT_COLOR.setHSL((hue + 0.66) % 1, 0.6, 0.75).getHexString()}`
      keySpec = orbit.key
      fillSpec = orbit.fill
      rimSpec = orbit.rim
      // the reflections sweep across the skin as well
      scene.environmentRotation.y += dt * 0.4 * s.speed
    }

    easeLight(key.current, keySpec, k)
    easeLight(fill.current, fillSpec, k)
    easeLight(rim.current, rimSpec, k)
    if (ambient.current) ambient.current.intensity = damp(ambient.current.intensity, rig.ambient * EXPOSURE, 4, dt)
    scene.environmentIntensity = damp(scene.environmentIntensity, rig.env * EXPOSURE, 4, dt)
  })

  return (
    <>
      <directionalLight ref={key} />
      <directionalLight ref={fill} />
      <directionalLight ref={rim} />
      <ambientLight ref={ambient} />
    </>
  )
}

/* ------------------------------------------------------------------ stage */

/** The laboratory scene: one liquid sculpture, its particles, its lights. */
export function LabScene({ pointer, reduced }: { pointer: ScenePointer; reduced: boolean }) {
  const camera = useThree((s) => s.camera)
  const liquid = useMemo(() => createLiquidMaterial(schemeColors[labDefaults.scheme]), [])
  useEffect(() => () => liquid.dispose(), [liquid])

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.05)
    labView.zoom = reduced ? labView.target : damp(labView.zoom, labView.target, 5, dt)
    camera.position.z = damp(camera.position.z, CAMERA_Z / labView.zoom, 8, dt)
  })

  return (
    <>
      <color attach="background" args={['#050609']} />
      <Studio resolution={192} />
      <LabLights />
      <LabSculpture liquid={liquid} pointer={pointer} reduced={reduced} />
      <LabParticles liquid={liquid} pointer={pointer} reduced={reduced} />
      <Effects bloom={0.9} />
    </>
  )
}

export { CAMERA_Z }
