import { Bloom, EffectComposer, SMAA, ToneMapping } from '@react-three/postprocessing'
import { SMAAPreset, ToneMappingMode } from 'postprocessing'
import { HalfFloatType } from 'three'

type EffectsProps = {
  /** Bloom strength. */
  bloom?: number
  /** Post-process anti-aliasing (off on the lowest tier). */
  smaa?: boolean
}

/**
 * Shared post chain: HDR bloom on highlights only, anti-aliasing, filmic tone mapping.
 * Highlights above 1.0 bloom, so ordinary surfaces stay crisp.
 */
export function Effects({ bloom = 0.9, smaa = true }: EffectsProps) {
  return (
    <EffectComposer multisampling={0} frameBufferType={HalfFloatType}>
      <Bloom
        mipmapBlur
        intensity={bloom}
        luminanceThreshold={1}
        luminanceSmoothing={0.25}
        radius={0.7}
        levels={7}
      />
      {smaa && <SMAA preset={SMAAPreset.HIGH} />}
      <ToneMapping mode={ToneMappingMode.ACES_FILMIC} />
    </EffectComposer>
  )
}
