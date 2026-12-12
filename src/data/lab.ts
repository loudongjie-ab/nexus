import type { NoiseParams } from '../three/LiquidMaterial'
import type { Lang } from './i18n'

export type Shape = 'sphere' | 'torus' | 'icosahedron' | 'blob'
export type Scheme = 'ion' | 'aurora' | 'silver' | 'rainbow'
export type LightMode = 'studio' | 'aurora' | 'void' | 'prism'

export type Option<T extends string> = { value: T; label: string; labelZh: string }

export const shapes: Option<Shape>[] = [
  { value: 'sphere', label: 'SPHERE', labelZh: '球体' },
  { value: 'torus', label: 'TORUS', labelZh: '圆环' },
  { value: 'icosahedron', label: 'ICOSAHEDRON', labelZh: '二十面体' },
  { value: 'blob', label: 'ABSTRACT BLOB', labelZh: '抽象团块' },
]

export const schemes: Option<Scheme>[] = [
  { value: 'ion', label: 'ELECTRIC BLUE', labelZh: '电光蓝' },
  { value: 'aurora', label: 'AURORA PURPLE', labelZh: '极光紫' },
  { value: 'silver', label: 'LIQUID SILVER', labelZh: '液态银' },
  { value: 'rainbow', label: 'CYBER RAINBOW', labelZh: '赛博虹彩' },
]

export const lightModes: Option<LightMode>[] = [
  { value: 'studio', label: 'STUDIO', labelZh: '影棚光' },
  { value: 'aurora', label: 'AURORA RIM', labelZh: '极光轮廓' },
  { value: 'void', label: 'BACKLIT VOID', labelZh: '背光虚空' },
  { value: 'prism', label: 'PRISM ORBIT', labelZh: '棱镜轨道' },
]

export const particleRange = { min: 0, max: 12000, step: 500 }
export const speedRange = { min: 0, max: 3, step: 0.05 }

/** Default sculpture parameters. RESET returns here. */
export const defaultNoise: NoiseParams = {
  amp: 0.17,
  freq: 0.9,
  flow: 0.42,
  glow: 1,
  metalness: 0.5,
  roughness: 0.08,
  transmit: 0.9,
}

/**
 * Each shape multiplies the shared noise so it keeps its own character even
 * after RANDOMIZE: the blob always stays a blob, the torus always stays a torus.
 */
export const shapeScale: Record<Shape, { amp: number; freq: number; flow: number }> = {
  sphere: { amp: 1, freq: 1, flow: 1 },
  torus: { amp: 1.3, freq: 1.5, flow: 1.3 },
  icosahedron: { amp: 0.85, freq: 1.3, flow: 1.1 },
  blob: { amp: 3.1, freq: 0.65, flow: 1.6 },
}

export const labDefaults = {
  shape: 'sphere' as Shape,
  scheme: 'ion' as Scheme,
  light: 'studio' as LightMode,
  particles: 6000,
  speed: 1,
}

export const labelOf = <T extends string>(options: Option<T>[], value: T, lang: Lang = 'en') =>
  (lang === 'zh' ? options.find((o) => o.value === value)?.labelZh : options.find((o) => o.value === value)?.label) ?? value

export type SchemeColors = {
  /** Colour of the cooler half of the inner light. */
  a: string
  /** Colour of the hotter half. */
  b: string
  /** 1 = the inner light cycles through the whole hue wheel. */
  rainbow: number
  /** Thin-film tint on the skin, 0..1. */
  iridescence: number
}

export const schemeColors: Record<Scheme, SchemeColors> = {
  ion: { a: '#48c8ff', b: '#c9f4ff', rainbow: 0, iridescence: 0.1 },
  aurora: { a: '#956bff', b: '#ecdcff', rainbow: 0, iridescence: 0.1 },
  silver: { a: '#dce4ee', b: '#7f8c9e', rainbow: 0, iridescence: 0 },
  rainbow: { a: '#48c8ff', b: '#956bff', rainbow: 1, iridescence: 0.85 },
}

export type LightSpec = { color: string; intensity: number; position: [number, number, number] }

export type LightRig = {
  key: LightSpec
  fill: LightSpec
  rim: LightSpec
  /** Strength of the reflected environment, 0..1. */
  env: number
  ambient: number
  /** Multiplier on the inner light. */
  glow: number
  /** The three lights orbit and cycle through the spectrum. */
  orbit: boolean
}

/** Three real lights plus the environment. Every value is eased between rigs. */
export const lightRigs: Record<LightMode, LightRig> = {
  studio: {
    key: { color: '#eef2f8', intensity: 2.4, position: [3.5, 4.5, 4.5] },
    fill: { color: '#8aa0c0', intensity: 0.7, position: [-4, -1, 3] },
    rim: { color: '#dce4ee', intensity: 1.5, position: [0, 3, -5] },
    env: 1,
    ambient: 0.25,
    glow: 1,
    orbit: false,
  },
  aurora: {
    key: { color: '#48c8ff', intensity: 5, position: [-5, 1.5, 1.5] },
    fill: { color: '#956bff', intensity: 5, position: [5, -1, 1.5] },
    rim: { color: '#e0c8ff', intensity: 2, position: [0, 4, -4] },
    env: 0.42,
    ambient: 0.06,
    glow: 1.1,
    orbit: false,
  },
  void: {
    key: { color: '#f2f2f2', intensity: 3.2, position: [0, 4.5, -5] },
    fill: { color: '#22304a', intensity: 0.35, position: [0, -3, 3] },
    rim: { color: '#050609', intensity: 0, position: [0, 0, -1] },
    env: 0.14,
    ambient: 0.02,
    glow: 1.7,
    orbit: false,
  },
  prism: {
    key: { color: '#48c8ff', intensity: 4.2, position: [5, 3, 2] },
    fill: { color: '#956bff', intensity: 4.2, position: [-5, 0, 2] },
    rim: { color: '#dce4ee', intensity: 2.6, position: [0, -4, -4] },
    env: 0.6,
    ambient: 0.1,
    glow: 1.15,
    orbit: true,
  },
}
