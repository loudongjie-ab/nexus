import { Component, type ErrorInfo, type ReactNode, useEffect } from 'react'
import { Cursor } from './components/Cursor'
import { Nav } from './components/Nav'
import { Preloader } from './components/Preloader'
import { startPointerTracking } from './lib/pointer'
import { About } from './sections/About'
import { Contact } from './sections/Contact'
import { Hero } from './sections/Hero'
import { Playground } from './sections/Playground'
import { UniverseSection } from './sections/Universe'
import { WorkDetail } from './sections/WorkDetail'
import { Works } from './sections/Works'
import { WorldCanvas } from './three/world/WorldCanvas'
import { selectPaused, useAppStore } from './store/app'

/** Last line of defence: a readable message instead of a blank page. */
class RootBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false }

  static getDerivedStateFromError() {
    return { failed: true }
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('[NEXUS] the page failed to render', error, info.componentStack)
  }

  render() {
    if (!this.state.failed) return this.props.children
    return (
      <div className="gutter flex h-svh flex-col items-start justify-center">
        <p className="eyebrow">NEXUS</p>
        <h1 className="mt-6 font-display text-4xl tracking-[-0.02em]">Something broke the illusion.</h1>
        <p className="mt-4 max-w-[40ch] text-sm leading-[1.8] text-mist">
          The page hit an unexpected error. Reloading rebuilds every scene from scratch.
        </p>
        <button
          type="button"
          onClick={() => window.location.reload()}
          className="eyebrow mt-8 border border-ink/20 px-6 py-3 text-ink transition-colors hover:bg-ink hover:text-void"
        >
          RELOAD
        </button>
      </div>
    )
  }
}

export default function App() {
  const locked = useAppStore(selectPaused)

  useEffect(() => startPointerTracking(), [])

  useEffect(() => {
    document.documentElement.classList.toggle('is-locked', locked)
    return () => document.documentElement.classList.remove('is-locked')
  }, [locked])

  return (
    <RootBoundary>
      <WorldCanvas />
      <main className="relative">
        <Hero />
        <UniverseSection />
        <Works />
        <Playground />
        <About />
        <Contact />
      </main>
      {/* keeps the fixed navigation readable while content passes beneath it */}
      <div
        aria-hidden
        className="pointer-events-none fixed inset-x-0 top-0 z-30 h-28 bg-gradient-to-b from-void/95 via-void/50 to-transparent"
      />
      <Nav />
      <WorkDetail />
      <Cursor />
      <Preloader />
      <div className="grain" aria-hidden />
    </RootBoundary>
  )
}
