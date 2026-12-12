import { useFrame, useThree } from '@react-three/fiber'
import { useRef } from 'react'
import { quality } from '../../lib/device'
import { useAppStore } from '../../store/app'

/** Frame time that counts as a drop: below ~38fps the picture starts to stutter. */
const SLOW_MS = 26
/** Sustain the drop this long before spending resolution on it (seconds). */
const HOLD_SLOW = 0.6
/** ...and this long before spending the resolution back (seconds). */
const HOLD_FAST = 1.4

/**
 * The world is the page's fixed background, so it is the one scene that is
 * always on screen while the visitor moves through it. When its frame time
 * sags (a heavy device, a hot GPU, another tab competing for it) the renderer
 * trades resolution for smoothness through R3F's performance budget; once the
 * frames are consistently fast again the resolution climbs back.
 *
 * Only runs after the opening: the intro is allowed to drop frames rather
 * than be shown at reduced resolution. Reduced motion renders on demand, so
 * there is nothing to adapt.
 */
export function AdaptiveResolution() {
  const tier = useAppStore((s) => s.tier)
  const { dprMin } = quality[tier]
  const initialDpr = useThree((s) => s.viewport.initialDpr)
  const ema = useRef(1000 / 60)
  const slowFor = useRef(0)
  const fastFor = useRef(0)

  useFrame((state, delta) => {
    const app = useAppStore.getState()
    if (app.phase !== 'ready' || app.reduced) return

    const ms = Math.min(delta, 0.25) * 1000
    ema.current += (ms - ema.current) * 0.1

    if (ema.current > SLOW_MS) {
      slowFor.current += delta
      fastFor.current = 0
    } else {
      slowFor.current = 0
      fastFor.current += delta
    }

    const ceiling = initialDpr || 1
    const current = state.viewport.dpr

    if (slowFor.current > HOLD_SLOW) {
      // Keep the budget pinned down while the frames stay slow: R3F lifts it
      // back to `max` after a short debounce, so the call is repeated.
      state.performance.regress()
      if (current > dprMin) state.setDpr(dprMin)
    } else if (
      fastFor.current > HOLD_FAST &&
      state.performance.current >= state.performance.max &&
      current < ceiling
    ) {
      state.setDpr(ceiling)
    }
  })

  return null
}
