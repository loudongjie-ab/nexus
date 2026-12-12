import type { ComponentType } from 'react'
import type { WorkId } from '../../data/works'
import type { StageProps } from './common'
import { ChromeArchitectureStage } from './ChromeArchitecture'
import { DigitalDreamStage } from './DigitalDream'
import { LiquidRealityStage } from './LiquidReality'
import { NebulaStage } from './Nebula'
import { OrganicMatterStage } from './OrganicMatter'
import { ParticleSoulStage } from './ParticleSoul'

export type { StageProps } from './common'

/** How each work is brought to life, and what its host needs to know. */
export type WorkScene = {
  Stage: ComponentType<StageProps & { count?: number }>
  /** Camera for scenes built from real geometry. Shader scenes draw a full-screen quad. */
  camera?: { position: [number, number, number]; fov: number }
  /** Raymarched: rendered below native resolution on purpose. */
  heavy?: boolean
  /** Particle budget at the highest tier. */
  particles?: number
}

export const scenes: Record<WorkId, WorkScene> = {
  'liquid-reality': { Stage: LiquidRealityStage },
  nebula: { Stage: NebulaStage },
  'organic-matter': { Stage: OrganicMatterStage, heavy: true },
  'chrome-architecture': {
    Stage: ChromeArchitectureStage,
    camera: { position: [0, 0.5, 7.2], fov: 38 },
  },
  'particle-soul': {
    Stage: ParticleSoulStage,
    camera: { position: [0, 0, 5.2], fov: 40 },
    particles: 14000,
  },
  'digital-dream': { Stage: DigitalDreamStage },
}
