import { useFrame, useThree } from '@react-three/fiber'
import { useEffect, useMemo, useRef, useState } from 'react'
import * as THREE from 'three'
import { HASH } from '../../lib/glsl'
import { smoothstep } from '../../lib/math'
import { intro } from '../../store/app'
import { worldScroll } from './shared'

const VERT = /* glsl */ `
varying vec2 vUv;
void main() {
  vUv = uv;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
`

// The word is written by a sweep of light: a soft front travels left to right,
// glyphs are blurred until the front has passed them, and the front itself glows.
const FRAG = /* glsl */ `
uniform sampler2D uMap;
uniform float uReveal;
uniform float uFade;
uniform vec3 uColor;
uniform vec3 uEdge;
varying vec2 vUv;
${HASH}

void main() {
  float row = hash21(vec2(floor(vUv.y * 90.0), 3.0));
  float x = vUv.x + (row - 0.5) * 0.05;
  float front = uReveal * 1.5 - 0.25;
  float d = front - x;
  float on = smoothstep(0.0, 0.1, d);
  if (on <= 0.0) discard;

  float soft = (1.0 - smoothstep(0.0, 0.3, d)) * 0.006;
  vec2 uv = vUv;
  float a = texture2D(uMap, uv).a * 0.4;
  a += 0.15 * (
    texture2D(uMap, uv + vec2(soft, 0.0)).a + texture2D(uMap, uv - vec2(soft, 0.0)).a +
    texture2D(uMap, uv + vec2(0.0, soft * 3.0)).a + texture2D(uMap, uv - vec2(0.0, soft * 3.0)).a
  );

  vec3 col = uColor;
  float edge = smoothstep(0.22, 0.0, d) * smoothstep(-0.02, 0.02, d);
  col += uEdge * edge * 2.4;

  gl_FragColor = vec4(col, a * on * uFade);
}
`

type TitleTexture = { texture: THREE.CanvasTexture; wordW: number; wordH: number; res: number }

/**
 * Rasterises the headline into a texture so it can live *inside* the 3D scene:
 * the installation occludes it, the camera parallaxes against it.
 */
async function makeTitleTexture(word: string, res: number): Promise<TitleTexture> {
  const height = res / 4
  const canvas = document.createElement('canvas')
  canvas.width = res
  canvas.height = height
  const ctx = canvas.getContext('2d')
  if (!ctx) throw new Error('2D context unavailable')

  const fontPx = height * 0.8
  const font = `500 ${fontPx}px "Space Grotesk Variable", "Helvetica Neue", Arial, sans-serif`
  try {
    await Promise.race([
      document.fonts.load(font, word),
      new Promise((resolve) => setTimeout(resolve, 2500)),
    ])
  } catch {
    /* fall back to the system font */
  }

  ctx.font = font
  ctx.fillStyle = '#ffffff'
  ctx.textBaseline = 'alphabetic'
  const tracking = fontPx * 0.07
  const glyphs = [...word]
  const widths = glyphs.map((g) => ctx.measureText(g).width)
  const total = widths.reduce((a, b) => a + b, 0) + tracking * (glyphs.length - 1)
  const probe = ctx.measureText(word)
  const ascent = probe.actualBoundingBoxAscent || fontPx * 0.7
  const descent = probe.actualBoundingBoxDescent || 0
  const baseline = (height - (ascent + descent)) / 2 + ascent

  let x = (res - total) / 2
  glyphs.forEach((g, i) => {
    ctx.fillText(g, x, baseline)
    x += widths[i] + tracking
  })

  const texture = new THREE.CanvasTexture(canvas)
  texture.colorSpace = THREE.SRGBColorSpace
  texture.minFilter = THREE.LinearMipmapLinearFilter
  texture.magFilter = THREE.LinearFilter
  return { texture, wordW: total, wordH: ascent + descent, res }
}

/** How far the headline sits behind the installation, and its depth of field. */
const TITLE_Z = -2.6
const BASE_DISTANCE = 10.6 - TITLE_Z
const FOV = 34

/** The giant headline, standing in space behind the installation. */
export function TitlePlane({ word, res }: { word: string; res: number }) {
  const size = useThree((s) => s.size)
  const mesh = useRef<THREE.Mesh>(null)
  const [title, setTitle] = useState<TitleTexture | null>(null)

  const material = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: VERT,
        fragmentShader: FRAG,
        uniforms: {
          uMap: { value: null },
          uReveal: { value: 0 },
          uFade: { value: 1 },
          // Just under the bloom threshold on purpose: the word stays crisp.
          uColor: { value: new THREE.Color('#f2f2f2').multiplyScalar(0.92) },
          uEdge: { value: new THREE.Color('#48c8ff').multiplyScalar(2.2) },
        },
        transparent: true,
        depthWrite: false,
      }),
    [],
  )

  useEffect(() => {
    let alive = true
    let made: TitleTexture | null = null
    makeTitleTexture(word, res)
      .then((result) => {
        if (!alive) {
          result.texture.dispose()
          return
        }
        made = result
        material.uniforms.uMap.value = result.texture
        setTitle(result)
      })
      .catch(() => setTitle(null))
    return () => {
      alive = false
      material.uniforms.uMap.value = null
      made?.texture.dispose()
    }
  }, [word, res, material])

  useEffect(() => () => material.dispose(), [material])

  // Fit the word to the viewport: ~84% of its width, never more than 30% of its height.
  useEffect(() => {
    const m = mesh.current
    if (!m || !title) return
    const aspect = size.width / Math.max(1, size.height)
    const visibleH = 2 * BASE_DISTANCE * Math.tan(THREE.MathUtils.degToRad(FOV / 2))
    const visibleW = visibleH * aspect
    const wordAspect = title.wordW / Math.max(1, title.wordH)
    const wordH = Math.min((visibleW * 0.84) / wordAspect, visibleH * 0.3)
    const wordW = wordH * wordAspect
    m.scale.set((wordW * title.res) / title.wordW, (wordH * (title.res / 4)) / title.wordH, 1)
    m.position.set(0, visibleH * 0.2, TITLE_Z)
  }, [size, title])

  useFrame(() => {
    material.uniforms.uReveal.value = intro.title
    material.uniforms.uFade.value = 1 - smoothstep(0.15, 0.7, worldScroll.hero)
  })

  if (!title) return null

  return (
    <mesh ref={mesh} material={material} renderOrder={3}>
      <planeGeometry args={[1, 1]} />
    </mesh>
  )
}
