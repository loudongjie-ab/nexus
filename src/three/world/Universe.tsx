import { useFrame } from '@react-three/fiber'
import { useEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { clamp, lerp, mulberry32, smoothstep } from '../../lib/math'
import { intro } from '../../store/app'
import { createLiquidMaterial, type LiquidMaterial } from '../LiquidMaterial'
import { EXPOSURE, pathAt, progressAtZ, worldScroll } from './shared'

type Kind = 'chrome' | 'glass' | 'ring' | 'orb'

type Item = {
  kind: Kind
  variant: number
  material: number
  position: [number, number, number]
  /** Journey progress at the item's depth: the camera passes it when p equals this. */
  at: number
  scale: number
  spin: [number, number, number]
  phase: number
  /** Extra drift against the scroll, different for every body. */
  parallax: number
  liquid?: boolean
}

type Cloud = { center: THREE.Vector3; radius: number; count: number; color: THREE.Color }

/* ------------------------------------------------------------------ layout */

function build(density: number) {
  const rnd = mulberry32(20461)

  const geometries: Record<Kind, THREE.BufferGeometry[]> = {
    chrome: [
      new THREE.TorusKnotGeometry(0.9, 0.26, 180, 24),
      new THREE.IcosahedronGeometry(1.15, 1),
      new THREE.TorusGeometry(1.1, 0.42, 40, 90),
      new THREE.OctahedronGeometry(1.25, 0),
      new THREE.BoxGeometry(1.5, 2.6, 0.4),
      new THREE.CapsuleGeometry(0.65, 1.5, 8, 20),
    ],
    glass: [
      new THREE.OctahedronGeometry(1.2, 0),
      new THREE.BoxGeometry(1.3, 1.3, 1.3),
      new THREE.IcosahedronGeometry(1.1, 0),
      new THREE.TetrahedronGeometry(1.5, 0),
      new THREE.PlaneGeometry(1.9, 2.6),
    ],
    ring: [new THREE.TorusGeometry(1.9, 0.012, 6, 160)],
    orb: [new THREE.SphereGeometry(1, 16, 12)],
  }

  const materials: Record<Kind, THREE.Material[]> = {
    chrome: [
      new THREE.MeshStandardMaterial({ color: '#dce4ee', metalness: 1, roughness: 0.12 }),
      new THREE.MeshStandardMaterial({ color: '#aab6cc', metalness: 1, roughness: 0.22 }),
      new THREE.MeshStandardMaterial({ color: '#c9c0e6', metalness: 1, roughness: 0.16 }),
    ],
    glass: [
      new THREE.MeshPhysicalMaterial({
        color: '#ffffff',
        roughness: 0.1,
        transmission: 1,
        thickness: 1.6,
        ior: 1.4,
        iridescence: 0.35,
        iridescenceIOR: 1.3,
        side: THREE.DoubleSide,
      }),
      new THREE.MeshPhysicalMaterial({
        color: '#cdbfff',
        roughness: 0.16,
        transmission: 1,
        thickness: 1.8,
        ior: 1.42,
        iridescence: 0.25,
        iridescenceIOR: 1.3,
        side: THREE.DoubleSide,
      }),
    ],
    ring: [
      new THREE.MeshBasicMaterial({ color: new THREE.Color('#48c8ff').multiplyScalar(2.6 * EXPOSURE) }),
      new THREE.MeshBasicMaterial({ color: new THREE.Color('#956bff').multiplyScalar(2.6 * EXPOSURE) }),
    ],
    orb: [new THREE.MeshBasicMaterial({ color: new THREE.Color('#ffffff').multiplyScalar(3 * EXPOSURE) })],
  }

  const liquid: LiquidMaterial = createLiquidMaterial({ a: '#8fb6d9', b: '#dce4ee' })
  liquid.apply({ amp: 0.3, freq: 1.4, flow: 0.5, glow: 0.6, roughness: 0.1, transmit: 0.75 })
  liquid.uniforms.uShape.value = 1
  liquid.uniforms.uTorusR.value = 0.9

  const path = new THREE.Vector3()
  const items: Item[] = []
  const COUNT = 34
  for (let i = 0; i < COUNT; i++) {
    const z = -3 - i * 2.0 - rnd() * 0.9
    const at = clamp(progressAtZ(z))
    pathAt(at, path)
    // Keep a clear channel around the camera path: nothing may cross its centre.
    const lateral = (i % 2 === 0 ? 1 : -1) * (3.4 + rnd() * 3.8)
    const roll = rnd()
    const kind: Kind = roll < 0.4 ? 'chrome' : roll < 0.66 ? 'glass' : roll < 0.83 ? 'ring' : 'orb'
    const variants = geometries[kind].length
    const scaleByKind: Record<Kind, [number, number]> = {
      chrome: [0.5, 1.15],
      glass: [0.5, 1.0],
      ring: [0.6, 1.25],
      orb: [0.06, 0.14],
    }
    items.push({
      kind,
      variant: Math.floor(rnd() * variants),
      material: kind === 'chrome' ? Math.floor(rnd() * 3) : kind === 'glass' ? Math.floor(rnd() * 2) : Math.floor(rnd() * 2),
      position: [path.x + lateral, path.y + (rnd() - 0.5) * 5.2, z],
      at,
      scale: lerp(scaleByKind[kind][0], scaleByKind[kind][1], rnd()),
      spin: [(rnd() - 0.5) * 0.34, (rnd() - 0.5) * 0.4, (rnd() - 0.5) * 0.26],
      phase: rnd() * Math.PI * 2,
      parallax: (rnd() - 0.5) * 5,
      liquid: kind === 'chrome' && i === 3,
    })
  }
  // The liquid body is a torus knot; make sure it is not rendered as a plain one.
  const liquidItem = items.find((item) => item.liquid)
  if (liquidItem) {
    liquidItem.variant = 0
    liquidItem.scale = 1
    liquidItem.position[0] = liquidItem.position[0] < 0 ? -4.4 : 4.4
  }

  // Particle clouds.
  const clouds: Cloud[] = []
  const cloudColors = ['#48c8ff', '#956bff', '#dce4ee', '#6fa8ff']
  const perCloud = Math.round(380 * density)
  for (let i = 0; i < 7; i++) {
    const z = -4 - i * 10 - rnd() * 3
    pathAt(clamp(progressAtZ(z)), path)
    const lateral = (i % 2 === 0 ? -1 : 1) * (1.5 + rnd() * 3)
    clouds.push({
      center: new THREE.Vector3(path.x + lateral, path.y + (rnd() - 0.5) * 4, z),
      radius: 1.6 + rnd() * 1.4,
      count: perCloud,
      color: new THREE.Color(cloudColors[i % cloudColors.length]).multiplyScalar(1.7 * EXPOSURE),
    })
  }

  const total = clouds.reduce((n, c) => n + c.count, 0)
  const positions = new Float32Array(total * 3)
  const colors = new Float32Array(total * 3)
  const seeds = new Float32Array(total)
  let cursor = 0
  for (const cloud of clouds) {
    for (let i = 0; i < cloud.count; i++) {
      const z = rnd() * 2 - 1
      const a = rnd() * Math.PI * 2
      const r = Math.sqrt(1 - z * z)
      const d = cloud.radius * Math.cbrt(rnd())
      positions[cursor * 3] = cloud.center.x + r * Math.cos(a) * d
      positions[cursor * 3 + 1] = cloud.center.y + z * d * 0.7
      positions[cursor * 3 + 2] = cloud.center.z + r * Math.sin(a) * d
      const b = 0.5 + rnd() * 0.5
      colors[cursor * 3] = cloud.color.r * b
      colors[cursor * 3 + 1] = cloud.color.g * b
      colors[cursor * 3 + 2] = cloud.color.b * b
      seeds[cursor] = rnd()
      cursor++
    }
  }
  const cloudGeometry = new THREE.BufferGeometry()
  cloudGeometry.setAttribute('position', new THREE.BufferAttribute(positions, 3))
  cloudGeometry.setAttribute('aColor', new THREE.BufferAttribute(colors, 3))
  cloudGeometry.setAttribute('aSeed', new THREE.BufferAttribute(seeds, 1))

  const cloudMaterial = new THREE.ShaderMaterial({
    vertexShader: CLOUD_VERT,
    fragmentShader: CLOUD_FRAG,
    uniforms: { uTime: { value: 0 }, uPixelRatio: { value: 1 }, uReveal: { value: 0 } },
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    transparent: false,
  })

  const dispose = () => {
    Object.values(geometries).flat().forEach((g) => g.dispose())
    Object.values(materials).flat().forEach((m) => m.dispose())
    liquid.material.dispose()
    liquid.core.dispose()
    cloudGeometry.dispose()
    cloudMaterial.dispose()
  }

  return { geometries, materials, liquid, items, cloudGeometry, cloudMaterial, dispose }
}

const CLOUD_VERT = /* glsl */ `
attribute float aSeed;
attribute vec3 aColor;
uniform float uTime;
uniform float uPixelRatio;
uniform float uReveal;
varying vec3 vColor;
varying float vAlpha;

void main() {
  vec3 p = position;
  p += 0.12 * vec3(sin(uTime * 0.3 + aSeed * 20.0), cos(uTime * 0.25 + aSeed * 30.0), sin(uTime * 0.2 + aSeed * 10.0));
  vec4 mv = modelViewMatrix * vec4(p, 1.0);
  float depth = -mv.z;
  gl_Position = projectionMatrix * mv;
  gl_PointSize = clamp((1.5 + aSeed * 2.5) * uPixelRatio * (22.0 / max(depth, 0.1)), 1.0, 9.0 * uPixelRatio);
  float twinkle = 0.7 + 0.3 * sin(uTime * (1.0 + aSeed * 2.0) + aSeed * 50.0);
  vAlpha = uReveal * twinkle * smoothstep(48.0, 20.0, depth) * smoothstep(1.0, 2.5, depth);
  vColor = aColor;
}
`

const CLOUD_FRAG = /* glsl */ `
varying vec3 vColor;
varying float vAlpha;
void main() {
  vec2 c = gl_PointCoord - 0.5;
  float d = length(c);
  if (d > 0.5) discard;
  float a = smoothstep(0.5, 0.05, d);
  a *= a;
  gl_FragColor = vec4(vColor * a * vAlpha, 1.0);
}
`

/* ------------------------------------------------------------------- scene */

/**
 * The digital universe: a corridor of chrome, glass and light that the camera
 * crosses while the page scrolls. Everything here is procedural.
 */
export function Universe({ reduced, density }: { reduced: boolean; density: number }) {
  const group = useRef<THREE.Group>(null)
  const meshGroup = useRef<THREE.Group>(null)
  const blue = useRef<THREE.PointLight>(null)
  const purple = useRef<THREE.PointLight>(null)
  const world = useMemo(() => build(density), [density])

  useEffect(() => () => world.dispose(), [world])

  useFrame((state, delta) => {
    const g = group.current
    if (!g) return
    const dt = Math.min(delta, 0.05)
    const t = state.clock.elapsedTime
    const h = worldScroll.hero
    const p = worldScroll.universe

    // The universe materialises while the installation is left behind. With
    // reduced motion the camera never leaves the hero, so it stays out of sight.
    const reveal = smoothstep(0, 0.4, h)
    g.visible = !reduced && h > 0.0005
    if (!g.visible) return

    const meshes = meshGroup.current?.children
    if (!meshes) return
    world.items.forEach((item, i) => {
      const mesh = meshes[i]
      if (!reduced) {
        mesh.rotation.x += item.spin[0] * dt
        mesh.rotation.y += item.spin[1] * dt
        mesh.rotation.z += item.spin[2] * dt
      }
      const float = reduced ? 0 : Math.sin(t * 0.35 + item.phase) * 0.22
      mesh.position.set(item.position[0], item.position[1] + (p - item.at) * item.parallax + float, item.position[2])
      mesh.scale.setScalar(item.scale * reveal * (0.2 + 0.8 * intro.sphere))
    })

    if (world.liquid && !reduced) world.liquid.uniforms.uTime.value += dt
    world.liquid.uniforms.uReveal.value = reveal * intro.sphere

    const cloud = world.cloudMaterial.uniforms
    if (!reduced) cloud.uTime.value += dt
    cloud.uPixelRatio.value = state.gl.getPixelRatio()
    cloud.uReveal.value = reveal * intro.sphere

    // Two lights travel with the camera so structures are lit as they pass.
    const cam = state.camera.position
    if (blue.current) blue.current.position.set(cam.x - 2.2, cam.y + 1.6, cam.z - 3)
    if (purple.current) purple.current.position.set(cam.x + 2.6, cam.y - 1.2, cam.z - 4.5)
  })

  return (
    <group ref={group} visible={false}>
      <group ref={meshGroup}>
        {world.items.map((item, i) => (
          <mesh
            key={i}
            geometry={world.geometries[item.kind][item.variant]}
            material={item.liquid ? world.liquid.material : world.materials[item.kind][item.material]}
          />
        ))}
      </group>
      <points geometry={world.cloudGeometry} material={world.cloudMaterial} frustumCulled={false} />
      <pointLight ref={blue} intensity={46 * EXPOSURE} color="#48c8ff" distance={26} decay={2} />
      <pointLight ref={purple} intensity={38 * EXPOSURE} color="#956bff" distance={26} decay={2} />
    </group>
  )
}
