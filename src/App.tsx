import { Component, type ErrorInfo, type ReactNode, useEffect } from 'react'
import { Cursor } from './components/Cursor'
import { Nav } from './components/Nav'
import { Preloader } from './components/Preloader'
import { startPointerTracking } from './lib/pointer'
import { useLang, useUI } from './lib/i18n'
import { About } from './sections/About'
import { Contact } from './sections/Contact'
import { Hero } from './sections/Hero'
import { Playground } from './sections/Playground'
import { UniverseSection } from './sections/Universe'
import { WorkDetail } from './sections/WorkDetail'
import { Works } from './sections/Works'
import { WorldCanvas } from './three/world/WorldCanvas'
import { selectPaused, useAppStore } from './store/app'

/** Readable last-resort screen; a function component so it can be translated. */
function RootFallback() {
  const ui = useUI()
  return (
    <div className="gutter flex h-svh flex-col items-start justify-center">
      <p className="eyebrow">NEXUS</p>
      <h1 className="mt-6 font-display text-4xl tracking-[-0.02em]">{ui.error.title}</h1>
      <p className="mt-4 max-w-[40ch] text-sm leading-[1.8] text-mist">{ui.error.body}</p>
      <button
        type="button"
        onClick={() => window.location.reload()}
        className="eyebrow mt-8 border border-ink/20 px-6 py-3 text-ink transition-colors hover:bg-ink hover:text-void"
      >
        {ui.error.reload}
      </button>
    </div>
  )
}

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
    return this.state.failed ? <RootFallback /> : this.props.children
  }
}

export default function App() {
  const locked = useAppStore(selectPaused)
  const lang = useLang()
  const ui = useUI()

  useEffect(() => startPointerTracking(), [])

  // The document language, title and description follow the interface language.
  useEffect(() => {
    document.documentElement.lang = lang === 'zh' ? 'zh-CN' : 'en'
    document.title = ui.meta.title
    document.querySelector('meta[name="description"]')?.setAttribute('content', ui.meta.description)
  }, [lang, ui])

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
