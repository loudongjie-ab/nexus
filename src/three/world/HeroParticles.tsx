import { useFrame, useThree } from '@react-three/fiber'
import { useEffect, useMemo } from 'react'
import * as THREE from 'three'
import { mulberry32 } from '../../lib/math'
import { pointer } from '../../lib/pointer'
import { intro } from '../../store/app'
import { EXPOSURE } from './shared'

const VERT = /* glsl */ `
attribute vec3 aScatter;
attribute float aSeed;
attribute float aSize;
uniform float uTime;
uniform float uGather;
uniform vec2 uMouse;
uniform float uAspect;
uniform float uPixelRatio;
varying float vAlpha;
varying float vMix;

void main() {
  // Each particle leaves on its own cue, so the cloud gathers instead of snapping.
  float g = smoothstep(0.0, 1.0, clamp((uGather - aSeed * 0.55) / 0.45, 0.0, 1.0));
  vec3 p = mix(aScatter, position, g);

  float t = uTime;
  float phase = aSeed * 6.2831853;
  p += 0.16 * (0.4 + aSeed) * vec3(
    sin(t * (0.16 + aSeed * 0.12) + phase * 7.0),
    cos(t * (0.13 + aSeed * 0.10) + phase * 4.0),
    sin(t * (0.11 + aSeed * 0.09) + phase * 6.0)
  );
  float orbit = t * 0.018 * (0.4 + aSeed);
  float c = cos(orbit), s = sin(orbit);
  p.xz = mat2(c, -s, s, c) * p.xz;

  vec4 mv = modelViewMatrix * vec4(p, 1.0);

  // Gentle push away from the cursor, measured on screen.
  vec4 clip = projectionMatrix * mv;
  vec2 ndc = clip.xy / max(clip.w, 0.001);
  vec2 away = (ndc - uMouse) * vec2(uAspect, 1.0);
  float push = smoothstep(0.38, 0.0, length(away)) * uGather;
  mv.xy += normalize(away + vec2(0.0001)) * push * (0.3 + 0.5 * aSeed);

  gl_Position = projectionMatrix * mv;

  float twinkle = 0.62 + 0.38 * sin(t * (0.8 + aSeed * 2.6) + phase * 17.0);
  float depth = -mv.z;
  gl_PointSize = clamp(aSize * uPixelRatio * (30.0 / max(depth, 0.1)), 1.0, 7.0 * uPixelRatio);

  vAlpha = g * twinkle * smoothstep(40.0, 14.0, depth) * smoothstep(1.6, 3.2, depth);
  vMix = aSeed;
}
`

const FRAG = /* glsl */ `
uniform vec3 uColorA;
uniform vec3 uColorB;
varying float vAlpha;
varying float vMix;

void main() {
  vec2 c = gl_PointCoord - 0.5;
  float d = length(c);
  if (d > 0.5) discard;
  float a = smoothstep(0.5, 0.06, d);
  a *= a;
  vec3 col = mix(uColorA, uColorB, smoothstep(0.0, 1.0, vMix));
  // One in seven is a plain bright speck.
  col = mix(col, vec3(0.92, 0.95, 1.0), step(0.86, fract(vMix * 7.31)));
  gl_FragColor = vec4(col * ${EXPOSURE.toFixed(4)} * 0.72 * a * vAlpha, 1.0);
}
`

function build(count: number) {
  const rnd = mulberry32(7)
  const position = new Float32Array(count * 3)
  const scatter = new Float32Array(count * 3)
  const seed = new Float32Array(count)
  const size = new Float32Array(count)

  for (let i = 0; i < count; i++) {
    // uniform direction on a sphere
    const z = rnd() * 2 - 1
    const a = rnd() * Math.PI * 2
    const r = Math.sqrt(1 - z * z)
    const dx = r * Math.cos(a)
    const dy = z
    const dz = r * Math.sin(a)

    if (rnd() < 0.62) {
      // halo hugging the installation
      const radius = 2.15 + 4.8 * Math.pow(rnd(), 2.6)
      position[i * 3] = dx * radius
      position[i * 3 + 1] = dy * radius * 0.74
      position[i * 3 + 2] = dz * radius
    } else {
      // loose dust drifting through the whole space
      const radius = 6 + 13 * rnd()
      const angle = rnd() * Math.PI * 2
      position[i * 3] = Math.cos(angle) * radius * 1.3
      position[i * 3 + 1] = (rnd() - 0.5) * 4
      position[i * 3 + 2] = Math.sin(angle) * radius - 4
    }

    const sr = 11 + 15 * rnd()
    scatter[i * 3] = dx * sr
    scatter[i * 3 + 1] = dy * sr
    scatter[i * 3 + 2] = dz * sr

    seed[i] = rnd()
    size[i] = 0.5 + Math.pow(rnd(), 3) * 2.1
  }

  const geometry = new THREE.BufferGeometry()
  geometry.setAttribute('position', new THREE.BufferAttribute(position, 3))
  geometry.setAttribute('aScatter', new THREE.BufferAttribute(scatter, 3))
  geometry.setAttribute('aSeed', new THREE.BufferAttribute(seed, 1))
  geometry.setAttribute('aSize', new THREE.BufferAttribute(size, 1))

  const material = new THREE.ShaderMaterial({
    vertexShader: VERT,
    fragmentShader: FRAG,
    uniforms: {
      uTime: { value: 0 },
      uGather: { value: 0 },
      uMouse: { value: new THREE.Vector2(10, 10) },
      uAspect: { value: 1 },
      uPixelRatio: { value: 1 },
      uColorA: { value: new THREE.Color('#48c8ff') },
      uColorB: { value: new THREE.Color('#956bff') },
    },
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    depthTest: true,
    // Transparent, so the dust stays out of the sphere's refraction buffer: a
    // bright speck seen through the skin came back as a blurred white blob.
    transparent: true,
  })

  return { geometry, material }
}

/**
 * Dust around the installation. It gathers during the opening, drifts forever
 * and leans away from the cursor.
 */
export function HeroParticles({ count }: { count: number }) {
  const gl = useThree((s) => s.gl)
  const size = useThree((s) => s.size)
  const { geometry, material } = useMemo(() => build(count), [count])

  useEffect(() => () => {
    geometry.dispose()
    material.dispose()
  }, [geometry, material])

  useFrame((_, delta) => {
    const u = material.uniforms
    u.uTime.value += Math.min(delta, 0.05)
    u.uGather.value = intro.particles
    u.uPixelRatio.value = gl.getPixelRatio()
    u.uAspect.value = size.width / Math.max(1, size.height)
    if (pointer.active && !pointer.touch) u.uMouse.value.set(pointer.x, pointer.y)
    else u.uMouse.value.set(10, 10)
  })

  return <points geometry={geometry} material={material} frustumCulled={false} />
}
