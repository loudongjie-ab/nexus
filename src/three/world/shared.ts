import { Color, Vector3 } from 'three'
import { smoothstep } from '../../lib/math'

/**
 * Scroll progress shared with the WebGL world. ScrollTrigger writes it once
 * per scroll update; the render loop reads it every frame. It lives outside
 * React on purpose: scrolling must never re-render the scene.
 */
export const worldScroll = {
  /** 0 → 1 while the hero leaves the viewport. */
  hero: 0,
  /** 0 → 1 across the whole digital-universe journey. */
  universe: 0,
  /** 0 → 1 while the works section slides over the world canvas. */
  cover: 0,
}

/** Drag-to-rotate state of the hero installation, written by the hero section. */
/** How far, in radians, the installation can be tilted up or down by dragging. */
export const PITCH_LIMIT = 1.2

export const heroDrag = {
  /** Accumulated rotation offset in radians. */
  x: 0,
  y: 0,
  /** Velocity carried over after the pointer is released. */
  vx: 0,
  vy: 0,
  active: false,
}

/* Palette (sRGB). */
export const PALETTE = {
  void: new Color('#050609'),
  abyss: new Color('#0a0d14'),
  ink: new Color('#f2f2f2'),
  mist: new Color('#858a99'),
  ion: new Color('#48c8ff'),
  aurora: new Color('#956bff'),
  chrome: new Color('#dce4ee'),
}

/**
 * post-processing applies tone mapping without three's built-in exposure
 * factor, so every light source is pre-scaled by this amount.
 */
export const EXPOSURE = 1 / 0.6

export const exposed = (hex: string, extra = 1) => new Color(hex).multiplyScalar(EXPOSURE * extra)

const PATH_START_Z = 10.6
const PATH_LENGTH = 76
/** The installation hangs a little below the horizon line. */
export const SPHERE_Y = -0.9

/**
 * The camera path through the digital universe. p = 0 is where the hero
 * leaves off, p = 1 is the far end. The path weaves sideways once it has
 * cleared the installation.
 */
export function pathAt(p: number, out: Vector3) {
  const env = smoothstep(0, 0.1, p)
  return out.set(
    2.4 * Math.sin(p * 6.0 + 0.3) * env,
    1.5 * Math.sin(p * 4.3 - 1.1) * env,
    PATH_START_Z - PATH_LENGTH * p,
  )
}

/** Journey progress at which the camera sits at depth z. */
export const progressAtZ = (z: number) => (PATH_START_Z - z) / PATH_LENGTH
