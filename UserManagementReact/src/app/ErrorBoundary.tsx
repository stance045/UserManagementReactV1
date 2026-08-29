import { Component, type ErrorInfo, type ReactNode } from 'react'
import { Button } from '@/components/ui/Button'
import { ErrorState } from '@/components/ui/States'

interface Props {
  children: ReactNode
  /** Shown instead of the default panel; receives the caught error. */
  fallback?: (error: Error, reset: () => void) => ReactNode
}

interface State {
  error: Error | null
}

/**
 * Catches render-time crashes so one broken route does not take the whole shell down.
 * Async failures never reach here — those are React Query's job.
 */
export class ErrorBoundary extends Component<Props, State> {
  state: State = { error: null }

  static getDerivedStateFromError(error: Error): State {
    return { error }
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('Unhandled render error:', error, info.componentStack)
  }

  reset = () => this.setState({ error: null })

  render() {
    const { error } = this.state
    if (!error) return this.props.children

    if (this.props.fallback) return this.props.fallback(error, this.reset)

    return (
      <div className="p-8">
        <ErrorState
          title="This page hit an unexpected error"
          description={error.message}
          onRetry={this.reset}
        />
        <div className="mt-4 flex justify-center">
          <Button variant="outline" onClick={() => window.location.reload()}>
            Reload the app
          </Button>
        </div>
      </div>
    )
  }
}
