import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import '@fontsource-variable/space-grotesk'
import '@fontsource-variable/inter'
import './index.css'
import App from './App'
import { useAppStore } from './store/app'
import { detectTier, detectWebGL, hasFinePointer, prefersReducedMotion } from './lib/device'

// Decide the hardware budget before anything renders.
const webgl = detectWebGL()
useAppStore.setState({
  webgl,
  // Without WebGL no first frame will ever arrive: the loading screen must not wait for one.
  worldReady: !webgl,
  tier: detectTier(),
  reduced: prefersReducedMotion(),
  finePointer: hasFinePointer(),
})

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
