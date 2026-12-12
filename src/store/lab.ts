import { create } from 'zustand'
import {
  defaultNoise,
  labDefaults,
  particleRange,
  shapeScale,
  speedRange,
  type LightMode,
  type Scheme,
  type Shape,
} from '../data/lab'
import type { NoiseParams } from '../three/LiquidMaterial'

export type LabValues = {
  shape: Shape
  scheme: Scheme
  light: LightMode
  particles: number
  speed: number
  /** Random variations layered over the defaults; cleared by RESET. */
  variation: Partial<NoiseParams> | null
}

type LabState = LabValues & {
  patch: (values: Partial<LabValues>) => void
  randomize: () => void
  reset: () => void
}

const SHAPES = ['sphere', 'torus', 'icosahedron', 'blob'] as const
const SCHEMES = ['ion', 'aurora', 'silver', 'rainbow'] as const
const LIGHTS = ['studio', 'aurora', 'void', 'prism'] as const

const pick = <T,>(list: readonly T[]) => list[Math.floor(Math.random() * list.length)]
const between = (min: number, max: number) => min + Math.random() * (max - min)

export const useLabStore = create<LabState>()((set) => ({
  ...labDefaults,
  variation: null,

  patch: (values) => set(values),

  randomize: () =>
    set({
      shape: pick(SHAPES),
      scheme: pick(SCHEMES),
      light: pick(LIGHTS),
      particles: Math.round(between(particleRange.max * 0.2, particleRange.max) / particleRange.step) * particleRange.step,
      speed: Math.round(between(speedRange.min + 0.3, speedRange.max * 0.75) * 20) / 20,
      variation: {
        amp: between(0.12, 0.58),
        freq: between(0.6, 2.3),
        flow: between(0.3, 1.5),
        glow: between(0.6, 1.9),
        roughness: between(0.05, 0.32),
        transmit: between(0.1, 0.7),
      },
    }),

  reset: () => set({ ...labDefaults, variation: null }),
}))

/** Effective deformation parameters for a shape under the current lab values. */
export function resolveNoise(values: LabValues, shape: Shape = values.shape): NoiseParams {
  const scale = shapeScale[shape]
  const base: NoiseParams = { ...defaultNoise, ...values.variation }
  return {
    ...base,
    // Capped so that even a wild random blob can never fold through itself.
    amp: Math.min(0.68, base.amp * scale.amp),
    freq: base.freq * scale.freq,
    flow: base.flow * scale.flow,
  }
}
