export type WorkId =
  | 'liquid-reality'
  | 'nebula'
  | 'organic-matter'
  | 'chrome-architecture'
  | 'particle-soul'
  | 'digital-dream'

export type Work = {
  id: WorkId
  index: string
  title: string
  /** One-line medium description. */
  category: string
  /** Short line shown next to the cover. */
  summary: string
  /** Longer text for the full-screen view. */
  description: string
  year: string
  medium: string
  /** Accent used for hover light and the detail view. */
  accent: string
  /** Cover proportions on desktop: alternating rhythm instead of a uniform grid. */
  format: 'wide' | 'tall'
  /** Short invitation shown inside the custom cursor. */
  cursor: string
}

export const works: Work[] = [
  {
    id: 'liquid-reality',
    index: '01',
    title: 'LIQUID REALITY',
    category: 'LIQUID METAL / FLUID DEFORMATION / SILVER REFLECTION',
    summary: 'A body of molten chrome that never settles.',
    description:
      'A living height field folds in on itself and recomputes its own reflection every frame, so the metal seems to think about the room it is standing in. Nothing is sculpted: the shape you see is turbulence, evaluated right now. Move across the surface to stir it.',
    year: '2026',
    medium: 'REAL-TIME GLSL / 60 FPS',
    accent: '#dce4ee',
    format: 'wide',
    cursor: 'STIR',
  },
  {
    id: 'nebula',
    index: '02',
    title: 'NEBULA',
    category: 'VIOLET-BLUE NEBULA / COSMIC DUST / SPATIAL LIGHT',
    summary: 'Interstellar gas, breathing at the speed of scroll.',
    description:
      'Three layers of ionised cloud drift at different depths, lit from inside by a star that never quite shows itself. Dust lanes cut through the glow and a sparse field of stars twinkles behind them. The scene is a volume, not a picture: moving across it slides each layer sideways and reveals the space between them.',
    year: '2026',
    medium: 'REAL-TIME GLSL / 60 FPS',
    accent: '#956bff',
    format: 'tall',
    cursor: 'DRIFT',
  },
  {
    id: 'organic-matter',
    index: '03',
    title: 'ORGANIC MATTER',
    category: 'ORGANIC FORM / SOFT MATERIAL / CONTINUOUS GROWTH',
    summary: 'Soft bodies that merge, split and keep growing.',
    description:
      'Six cells float in a pearl-coloured medium. They reach for each other, fuse into one organism and separate again, over and over, never repeating a pose. Light sinks into the surface instead of bouncing off it, which is what makes flesh look soft. The colony leans towards whatever comes close, as if it were warmth.',
    year: '2026',
    medium: 'RAYMARCHED SDF / REAL-TIME',
    accent: '#f3d9e6',
    format: 'tall',
    cursor: 'GROW',
  },
  {
    id: 'chrome-architecture',
    index: '04',
    title: 'CHROME ARCHITECTURE',
    category: 'FUTURE ARCHITECTURE / MIRROR MATERIAL / GEOMETRIC SPACE',
    summary: 'A city of mirrors with nobody left to reflect.',
    description:
      'Monoliths of perfect chrome stand in a darkness that has no ground. Their only light comes from thin luminous seams, and their only texture is each other. The camera circles the plaza slowly while you tilt the horizon, so the skyline is rebuilt from a new angle every second.',
    year: '2026',
    medium: 'PBR / REAL-TIME REFLECTIONS',
    accent: '#8fb6d9',
    format: 'wide',
    cursor: 'ORBIT',
  },
  {
    id: 'particle-soul',
    index: '05',
    title: 'PARTICLE SOUL',
    category: 'PARTICLE AGGREGATION / DISSOLUTION / KINETIC ENERGY',
    summary: 'Thousands of particles deciding whether to be a shape.',
    description:
      'A cloud of charged dust gathers into a body, holds it for a moment, then loses its nerve and falls apart. Between the two states each particle takes its own path through a field of turbulence, so the transition is never the same twice. Come close and the body flinches.',
    year: '2026',
    medium: 'GPU PARTICLES / REAL-TIME',
    accent: '#48c8ff',
    format: 'wide',
    cursor: 'PULSE',
  },
  {
    id: 'digital-dream',
    index: '06',
    title: 'DIGITAL DREAM',
    category: 'SURREAL ABSTRACT ART / DREAM SPACE / SOFT LIGHT',
    summary: 'A horizon that only exists while you are looking at it.',
    description:
      'A pale sun hangs over water that was never poured. Glass lenses float past it, bending the light into slow halos, while dust rises instead of falling. Everything is slightly out of focus, the way a place looks when you are trying to remember it. The light source follows you.',
    year: '2026',
    medium: 'REAL-TIME GLSL / 60 FPS',
    accent: '#b9c4ff',
    format: 'tall',
    cursor: 'DREAM',
  },
]
