import { mulberry32 } from './math'

export type Tier = 'high' | 'medium' | 'low'

/** Quality budget per device tier. Runtime adaptation only ever moves down from here. */
export type Quality = {
  /** Upper and lower bound of the device pixel ratio the renderer may use. */
  dprMax: number
  dprMin: number
  /** Particle budget multiplier. */
  particles: number
  /** Post-processing anti-aliasing. */
  smaa: boolean
  /** Resolution of the procedural reflection environment. */
  envRes: number
  /** Resolution of the refraction buffer relative to the canvas. */
  transmissionScale: number
  /** Number of volumetric light shafts. */
  shafts: number
  /** Internal resolution of raymarched covers. */
  marchScale: number
}

export const quality: Record<Tier, Quality> = {
  high: {
    dprMax: 1.75,
    dprMin: 0.85,
    particles: 1,
    smaa: true,
    envRes: 256,
    transmissionScale: 1,
    shafts: 5,
    marchScale: 0.85,
  },
  medium: {
    dprMax: 1.25,
    dprMin: 0.7,
    particles: 0.6,
    smaa: true,
    envRes: 160,
    transmissionScale: 0.6,
    shafts: 3,
    marchScale: 0.65,
  },
  low: {
    dprMax: 1,
    dprMin: 0.6,
    particles: 0.32,
    smaa: false,
    envRes: 96,
    transmissionScale: 0.45,
    shafts: 2,
    marchScale: 0.5,
  },
}

/**
 * Development-only query flags for walking the fallbacks by hand: `?nogl`
 * pretends WebGL is missing, `?reduced` pretends reduced motion is requested.
 * Vite strips both from production builds.
 */
const devFlag = (name: string) => import.meta.env.DEV && typeof window !== 'undefined' && window.location.search.includes(name)

export function detectWebGL(): boolean {
  if (devFlag('nogl')) return false
  try {
    const canvas = document.createElement('canvas')
    const gl = (canvas.getContext('webgl2') ?? canvas.getContext('webgl')) as WebGLRenderingContext | null
    if (!gl) return false
    // Hand the probe context straight back instead of waiting for the GC.
    gl.getExtension('WEBGL_lose_context')?.loseContext()
    return true
  } catch {
    return false
  }
}

type NavInfo = Navigator & { deviceMemory?: number }

/**
 * Coarse hardware guess used as the *starting* budget.
 * It is intentionally conservative: it is cheaper to scale up later than to
 * drop frames during the opening sequence.
 */
export function detectTier(): Tier {
  const nav = navigator as NavInfo
  const coarse = window.matchMedia('(pointer: coarse)').matches
  const memory = nav.deviceMemory ?? 8
  const cores = nav.hardwareConcurrency ?? 8
  const shortSide = Math.min(window.screen.width, window.screen.height)
  const longSide = Math.max(window.screen.width, window.screen.height)

  if (coarse) {
    // Phones and tablets: memory is the best available proxy for GPU class.
    if (memory <= 4 || cores <= 4) return 'low'
    if (shortSide < 820) return memory >= 8 && cores >= 8 && longSide >= 1100 ? 'medium' : 'low'
    return 'medium'
  }
  if (memory <= 4 || cores <= 4) return 'low'
  if (memory <= 8 && cores <= 8) return 'medium'
  return 'high'
}

export function prefersReducedMotion(): boolean {
  return devFlag('reduced') || window.matchMedia('(prefers-reduced-motion: reduce)').matches
}

export function hasFinePointer(): boolean {
  return window.matchMedia('(pointer: fine)').matches
}

export const random = mulberry32(20260101)
