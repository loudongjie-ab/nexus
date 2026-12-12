import * as THREE from 'three'
import { FBM, NOISE, SIMPLEX_3D } from '../lib/glsl'

/**
 * Deformation and look of the liquid-metal material.
 * Shared by the hero installation and the laboratory sculpture.
 */
export type NoiseParams = {
  /** Displacement distance in object units. */
  amp: number
  /** Noise frequency: low = broad folds, high = fine ripples. */
  freq: number
  /** How fast the field flows. */
  flow: number
  /** Brightness of the light flowing inside the body. */
  glow: number
  /** 0 = glass, 1 = mirror. In between, the skin both reflects and lets light through. */
  metalness: number
  roughness: number
  /** How much of what lies behind and inside the body is refracted through it. */
  transmit: number
}

export type LiquidUniforms = {
  uTime: { value: number }
  uAmp: { value: number }
  uFreq: { value: number }
  uFlow: { value: number }
  uGlow: { value: number }
  /**
   * How the body is deformed.
   * 0 = closed body (radially), 1 = torus (along the tube normal),
   * 2 = faceted body (radially, but shaded with flat faces).
   */
  uShape: { value: number }
  uTorusR: { value: number }
  uColorA: { value: THREE.Color }
  uColorB: { value: THREE.Color }
  uRainbow: { value: number }
  /** 0 = invisible in the dark, 1 = fully materialised. */
  uReveal: { value: number }
  uTransmit: { value: number }
  /** 0..1, rises while the cursor is close: the body gets slightly more energetic. */
  uPulse: { value: number }
}

/* ------------------------------------------------------------- outer skin */

const VERT_HEAD = /* glsl */ `
${SIMPLEX_3D}
${FBM}
uniform float uTime;
uniform float uAmp;
uniform float uFreq;
uniform float uFlow;
uniform float uPulse;
uniform int uShape;
uniform float uTorusR;
varying vec3 vLiquidPos;

// Direction in which a surface point may move. A pure function of the position,
// so duplicated vertices (seams, hard edges) always land in the same place.
vec3 liquidDir(vec3 p) {
  if (uShape == 1) {
    vec3 ring = vec3(normalize(p.xy) * uTorusR, 0.0);
    return normalize(p - ring);
  }
  return normalize(p);
}

// Broad folds with only a trace of ripple, so the metal flows instead of crumpling.
float liquidField(vec3 p, float t) {
  vec3 q = p * uFreq + vec3(0.0, t * 0.31, -t * 0.17);
  return 0.62 * snoise(q) + 0.26 * snoise(q * 2.02 + 11.3) + 0.12 * snoise(q * 4.07 + 27.9);
}

vec3 liquidDisplace(vec3 p, float t) {
  return p + liquidDir(p) * (liquidField(p, t) * uAmp * (1.0 + 0.22 * uPulse));
}
`

// Replaces <begin_vertex>: displaces the surface, then rebuilds the normal by
// central differences so the lighting follows the deformed shape exactly.
const VERT_BODY = /* glsl */ `
vec3 liquidBase = position;
// The tangent frame the normal is measured in: the tube normal for a torus, the
// face normal for a faceted body (so its edges stay sharp), the radius otherwise.
vec3 liquidFrame = uShape == 1
  ? normalize(liquidBase - vec3(normalize(liquidBase.xy) * uTorusR, 0.0))
  : (uShape == 2 ? normalize(normal) : normalize(liquidBase));
float liquidT = uTime * uFlow;
vec3 transformed = liquidDisplace(liquidBase, liquidT);
vLiquidPos = liquidBase;

vec3 liquidUp = abs(liquidFrame.y) < 0.99 ? vec3(0.0, 1.0, 0.0) : vec3(1.0, 0.0, 0.0);
vec3 liquidTan = normalize(cross(liquidUp, liquidFrame));
vec3 liquidBit = cross(liquidFrame, liquidTan);
float liquidEps = 0.01;
vec3 liquidPa = liquidDisplace(liquidBase + liquidTan * liquidEps, liquidT)
              - liquidDisplace(liquidBase - liquidTan * liquidEps, liquidT);
vec3 liquidPb = liquidDisplace(liquidBase + liquidBit * liquidEps, liquidT)
              - liquidDisplace(liquidBase - liquidBit * liquidEps, liquidT);
vec3 objectNormal = normalize(cross(liquidPa, liquidPb));
#include <defaultnormal_vertex>
#include <normal_vertex>
`

const FRAG_HEAD = /* glsl */ `
${SIMPLEX_3D}
${FBM}
uniform float uTime;
uniform float uFlow;
uniform float uGlow;
uniform float uReveal;
uniform float uRainbow;
uniform float uTransmit;
uniform float uPulse;
uniform vec3 uColorA;
uniform vec3 uColorB;
varying vec3 vLiquidPos;

vec3 liquidHue(vec3 color, float shift) {
  const vec3 k = vec3(0.57735);
  float c = cos(shift);
  return color * c + cross(k, color) * sin(shift) + k * dot(k, color) * (1.0 - c);
}
`

// A trace of the inner light clings to the rim of the skin, so the silhouette
// never goes fully dark even where the core is hidden.
const FRAG_LIGHT = /* glsl */ `
float liquidNdv = saturate(dot(normal, normalize(vViewPosition)));
float liquidFres = pow(1.0 - liquidNdv, 2.4);
float liquidT = uTime * 0.22 * uFlow;
vec3 liquidP = vLiquidPos * 1.35;
float liquidN1 = fbm3(liquidP + vec3(0.0, liquidT, -liquidT * 0.6));
float liquidN2 = fbm2(liquidP * 0.7 - vec3(liquidT * 0.5, 0.0, liquidT * 0.3));
float liquidSoft = smoothstep(-0.2, 0.8, liquidN1 + 0.3 * liquidN2);
vec3 liquidTint = mix(uColorA, uColorB, smoothstep(-0.6, 0.6, liquidN2));
liquidTint = mix(liquidTint, liquidHue(vec3(0.35, 0.78, 1.0), liquidN2 * 3.0 + uTime * 0.35), uRainbow);
totalEmissiveRadiance += liquidTint * liquidSoft * liquidFres * 0.3 * uGlow * uReveal;
`

/* --------------------------------------------------------------- inner core */

const CORE_VERT = /* glsl */ `
varying vec3 vPos;
varying vec3 vNormal;
varying vec3 vView;
void main() {
  vPos = position;
  vec4 mv = modelViewMatrix * vec4(position, 1.0);
  vNormal = normalize(normalMatrix * normal);
  vView = -mv.xyz;
  gl_Position = projectionMatrix * mv;
}
`

// A ball of slow plasma: domain-warped currents that are brightest at the
// centre and fade towards the limb, which is what makes it read as a volume.
// The field is stretched along the vertical, so the light runs in long strands
// instead of speckling into isolated spots.
const CORE_FRAG = /* glsl */ `
uniform float uTime;
uniform float uFlow;
uniform float uGlow;
uniform float uReveal;
uniform float uRainbow;
uniform float uPulse;
uniform vec3 uColorA;
uniform vec3 uColorB;
varying vec3 vPos;
varying vec3 vNormal;
varying vec3 vView;
${NOISE}

void main() {
  vec3 p = vPos * 1.05;
  float t = uTime * 0.16 * uFlow;
  vec2 warp = vec2(fbm3(p + vec3(0.0, t, 0.0)), fbm3(p + vec3(4.7, -t * 0.8, 2.3)));
  float n = fbm3(p * vec3(1.85, 0.62, 1.85) + vec3(warp * 0.95, t * 0.5));
  float current = smoothstep(-0.05, 0.8, n);
  // Only the crest of a current runs silver-white; the body stays coloured.
  float crest = pow(current, 3.0);
  vec3 tint = mix(uColorA, uColorB, smoothstep(-0.6, 0.6, warp.x));
  tint = mix(tint, vec3(0.96, 0.98, 1.0), crest * 0.75);
  tint = mix(tint, hueShift(vec3(0.35, 0.78, 1.0), n * 3.0 + uTime * 0.35), uRainbow);
  float limb = pow(clamp(dot(normalize(vNormal), normalize(vView)), 0.0, 1.0), 0.7);
  float energy = (0.2 + 1.15 * pow(current, 1.7)) * limb * (1.0 + 0.3 * uPulse);
  gl_FragColor = vec4(tint * energy * 1.35 * uGlow * uReveal, 1.0);
}
`

/* ----------------------------------------------------------------- factory */

export type LiquidMaterial = {
  /** The mirror-like skin. */
  material: THREE.MeshPhysicalMaterial
  /** The glowing body seen through the skin. */
  core: THREE.ShaderMaterial
  uniforms: LiquidUniforms
  apply: (params: Partial<NoiseParams>) => void
  dispose: () => void
}

export function createLiquidMaterial(colors: { a: string; b: string }): LiquidMaterial {
  const uniforms: LiquidUniforms = {
    uTime: { value: 0 },
    uAmp: { value: 0.17 },
    uFreq: { value: 0.9 },
    uFlow: { value: 0.42 },
    uGlow: { value: 1 },
    uShape: { value: 0 },
    uTorusR: { value: 1 },
    uColorA: { value: new THREE.Color(colors.a) },
    uColorB: { value: new THREE.Color(colors.b) },
    uRainbow: { value: 0 },
    uReveal: { value: 1 },
    uTransmit: { value: 0.9 },
    uPulse: { value: 0 },
  }

  const material = new THREE.MeshPhysicalMaterial({
    color: 0xffffff,
    // Half metal: the skin mirrors the room and still lets the core through.
    metalness: 0.5,
    roughness: 0.08,
    // Must be > 0 at creation: three compiles the refraction code only then.
    transmission: 1,
    thickness: 2.6,
    ior: 1.45,
    iridescence: 0.12,
    iridescenceIOR: 1.3,
    iridescenceThicknessMinimum: 120,
    iridescenceThicknessMaximum: 440,
  })

  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms)

    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', `#include <common>\n${VERT_HEAD}`)
      // The normal is rebuilt after displacement, see VERT_BODY.
      .replace('#include <beginnormal_vertex>', '')
      .replace('#include <defaultnormal_vertex>', '')
      .replace('#include <normal_vertex>', '')
      .replace('#include <begin_vertex>', VERT_BODY)

    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>\n${FRAG_HEAD}`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>\n${FRAG_LIGHT}`)
      .replace(
        'material.transmission = transmission;',
        // The skin is thickest at grazing angles, where it turns back into a mirror.
        'material.transmission = uTransmit * (1.0 - 0.7 * liquidFres);',
      )
      .replace('#include <opaque_fragment>', 'outgoingLight *= uReveal;\n#include <opaque_fragment>')
  }
  material.customProgramCacheKey = () => 'nexus-liquid-4'

  const coreUniforms = {
    uTime: uniforms.uTime,
    uFlow: uniforms.uFlow,
    uGlow: uniforms.uGlow,
    uReveal: uniforms.uReveal,
    uRainbow: uniforms.uRainbow,
    uPulse: uniforms.uPulse,
    uColorA: uniforms.uColorA,
    uColorB: uniforms.uColorB,
  }
  const core = new THREE.ShaderMaterial({ vertexShader: CORE_VERT, fragmentShader: CORE_FRAG, uniforms: coreUniforms })

  const apply = (params: Partial<NoiseParams>) => {
    if (params.amp !== undefined) uniforms.uAmp.value = params.amp
    if (params.freq !== undefined) uniforms.uFreq.value = params.freq
    if (params.flow !== undefined) uniforms.uFlow.value = params.flow
    if (params.glow !== undefined) uniforms.uGlow.value = params.glow
    if (params.transmit !== undefined) uniforms.uTransmit.value = params.transmit
    if (params.metalness !== undefined) material.metalness = params.metalness
    if (params.roughness !== undefined) material.roughness = params.roughness
  }

  const dispose = () => {
    material.dispose()
    core.dispose()
  }

  return { material, core, uniforms, apply, dispose }
}
