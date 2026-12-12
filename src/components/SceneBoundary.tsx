import { Component, type ErrorInfo, type ReactNode } from 'react'

type Props = { children: ReactNode; fallback: ReactNode; onError?: (error: Error) => void }
type State = { failed: boolean }

/**
 * A WebGL scene can fail for reasons no code can prevent (blocked GPU, driver
 * reset, context lost on wake). The page must stay readable when it does.
 */
export class SceneBoundary extends Component<Props, State> {
  state: State = { failed: false }

  static getDerivedStateFromError(): State {
    return { failed: true }
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('[NEXUS] scene failed, showing fallback', error, info.componentStack)
    this.props.onError?.(error)
  }

  render() {
    return this.state.failed ? this.props.fallback : this.props.children
  }
}
