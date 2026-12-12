import { useFrame, useThree } from '@react-three/fiber'
import { useEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { clamp, mulberry32 } from '../../lib/math'
import type { StageProps } from './common'

const VERT = /* glsl */ `
attribute vec3 aA;
attribute vec3 aB;
attribute vec3 aCloud;
attribute float aSeed;
uniform float uTime;
uniform float uMorph;
uniform float uShapeMix;
uniform float uPixelRatio;
uniform vec2 uMouse;
uniform float uAspect;
varying float vAlpha;
varying vec3 vColor;

void main() {
  float seed = aSeed;
  vec3 shape = mix(aA, aB, uShapeMix);
  // Every particle leaves on its own cue, so the cloud gathers instead of snapping.
  float local = smoothstep(0.0, 1.0, clamp((uMorph - seed * 0.35) / 0.65, 0.0, 1.0));
  vec3 p = mix(aCloud, shape, local);

  float t = uTime;
  vec3 turb = vec3(
    sin(t * 0.6 + seed * 40.0 + p.y * 2.0),
    cos(t * 0.5 + seed * 30.0 + p.x * 2.0),
    sin(t * 0.45 + seed * 20.0 + p.z * 2.0)
  );
  p += turb * ((1.0 - local) * 0.35 + 0.02);
  p *= 1.0 + 0.03 * sin(t * 1.2 + seed * 6.2831853) * local;

  float a = t * 0.12;
  p.xz = mat2(cos(a), -sin(a), sin(a), cos(a)) * p.xz;

  vec4 mv = modelViewMatrix * vec4(p, 1.0);

  // The body flinches away from the cursor.
  vec4 clip = projectionMatrix * mv;
  vec2 ndc = clip.xy / max(clip.w, 0.001);
  vec2 away = (ndc - uMouse) * vec2(uAspect, 1.0);
  float push = smoothstep(0.35, 0.0, length(away)) * local;
  mv.xy += normalize(away + 0.0001) * push * 0.5;
  gl_Position = projectionMatrix * mv;

  float depth = -mv.z;
  gl_PointSize = clamp((1.2 + seed * 2.2) * uPixelRatio * (26.0 / max(depth, 0.1)), 1.0, 6.0 * uPixelRatio);
  float twinkle = 0.7 + 0.3 * sin(t * (1.0 + seed * 2.0) + seed * 50.0);
  vAlpha = (0.35 + 0.65 * local) * twinkle * smoothstep(12.0, 3.0, depth);
  vColor = mix(vec3(0.28, 0.78, 1.0), vec3(0.58, 0.42, 1.0), smoothstep(-1.2, 1.2, shape.y + seed * 0.4 - 0.2));
}
`

const FRAG = /* glsl */ `
varying float vAlpha;
varying vec3 vColor;
void main() {
  vec2 c = gl_PointCoord - 0.5;
  float d = length(c);
  if (d > 0.5) discard;
  float a = smoothstep(0.5, 0.05, d);
  gl_FragColor = vec4(vColor * a * vAlpha * 1.5, 1.0);
}
`

/** Seconds per gather → hold → dissolve cycle. */
const CYCLE = 9

function build(count: number) {
  const rnd = mulberry32(505)
  const knot = new THREE.TorusKnotGeometry(0.92, 0.3, 220, 36)
  const knotPositions = knot.attributes.position
  const a = new Float32Array(count * 3)
  const b = new Float32Array(count * 3)
  const cloud = new Float32Array(count * 3)
  const seeds = new Float32Array(count)

  for (let i = 0; i < count; i++) {
    // shape A: the surface of a knot
    const v = Math.floor(rnd() * knotPositions.count) * 3
    a[i * 3] = knotPositions.array[v] + (rnd() - 0.5) * 0.03
    a[i * 3 + 1] = knotPositions.array[v + 1] + (rnd() - 0.5) * 0.03
    a[i * 3 + 2] = knotPositions.array[v + 2] + (rnd() - 0.5) * 0.03

    // shape B: a rough shell
    const z = rnd() * 2 - 1
    const angle = rnd() * Math.PI * 2
    const ring = Math.sqrt(1 - z * z)
    const radius = 1.25 + 0.12 * Math.sin(angle * 5.0 + z * 7.0)
    b[i * 3] = ring * Math.cos(angle) * radius
    b[i * 3 + 1] = z * radius
    b[i * 3 + 2] = ring * Math.sin(angle) * radius

    // dispersed: anywhere in a wide volume
    const cz = rnd() * 2 - 1
    const ca = rnd() * Math.PI * 2
    const cr = Math.sqrt(1 - cz * cz)
    const cd = 3.2 * Math.cbrt(rnd())
    cloud[i * 3] = cr * Math.cos(ca) * cd
    cloud[i * 3 + 1] = cz * cd * 0.8
    cloud[i * 3 + 2] = cr * Math.sin(ca) * cd

    seeds[i] = rnd()
  }
  knot.dispose()

  const geometry = new THREE.BufferGeometry()
  geometry.setAttribute('position', new THREE.BufferAttribute(a.slice(), 3))
  geometry.setAttribute('aA', new THREE.BufferAttribute(a, 3))
  geometry.setAttribute('aB', new THREE.BufferAttribute(b, 3))
  geometry.setAttribute('aCloud', new THREE.BufferAttribute(cloud, 3))
  geometry.setAttribute('aSeed', new THREE.BufferAttribute(seeds, 1))

  const material = new THREE.ShaderMaterial({
    vertexShader: VERT,
    fragmentShader: FRAG,
    uniforms: {
      uTime: { value: 0 },
      uMorph: { value: 0 },
      uShapeMix: { value: 0 },
      uPixelRatio: { value: 1 },
      uMouse: { value: new THREE.Vector2(0, 0) },
      uAspect: { value: 1 },
    },
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    transparent: true,
  })
  return { geometry, material }
}

const easeInOut = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2)

/** How assembled the body is at a point of its cycle, and which shape it is forming. */
export function soulState(cycle: number) {
  let morph: number
  if (cycle < 0.3) morph = easeInOut(cycle / 0.3)
  else if (cycle < 0.5) morph = 1
  else if (cycle < 0.74) morph = 1 - easeInOut((cycle - 0.5) / 0.24)
  else morph = 0
  return morph
}

/**
 * WORK 05 — PARTICLE SOUL
 * Thousands of charged specks that gather into a body, hold it, lose their
 * nerve and fall apart. Between the two states every particle takes its own
 * path through a field of turbulence.
 */
export function ParticleSoulStage({ pointer, reduced, detail, count = 14000 }: StageProps & { count?: number }) {
  const gl = useThree((s) => s.gl)
  const size = useThree((s) => s.size)
  const camera = useThree((s) => s.camera)
  const clock = useRef({ time: 0 })
  const { geometry, material } = useMemo(() => build(count), [count])

  useEffect(
    () => () => {
      geometry.dispose()
      material.dispose()
    },
    [geometry, material],
  )

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.05)
    if (!reduced) clock.current.time += dt * (detail ? 0.8 : 1)
    const time = clock.current.time
    const p = pointer
    const k = reduced ? 1 : Math.min(1, dt * 5)

    // alternate the target shape while the cloud is fully dispersed
    const index = Math.floor(time / CYCLE)
    const u = material.uniforms
    u.uTime.value = time
    u.uMorph.value = reduced ? 1 : soulState((time / CYCLE) % 1)
    u.uShapeMix.value += (index % 2 - u.uShapeMix.value) * Math.min(1, dt * 1.5)
    u.uPixelRatio.value = gl.getPixelRatio()
    u.uAspect.value = size.width / Math.max(1, size.height)
    const mouse = u.uMouse.value as THREE.Vector2
    // dispersed specks ignore the cursor: only a formed body can flinch
    // In NDC (-1..1); parked far below the frame when the cursor is away.
    const tx = p.inside && !reduced ? clamp(p.x, 0, 1) * 2 - 1 : 0
    const ty = p.inside && !reduced ? clamp(p.y, 0, 1) * 2 - 1 : -4
    mouse.x += (tx - mouse.x) * k
    mouse.y += (ty - mouse.y) * k

    camera.position.z = detail ? 6.6 : 5.4
    camera.lookAt(0, 0, 0)
  })

  return <points geometry={geometry} material={material} frustumCulled={false} />
}
