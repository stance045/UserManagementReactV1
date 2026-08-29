import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import App from './App'
import { env } from './lib/env'
import './index.css'

async function bootstrap() {
  // Optional MSW-backed run, so the UI can be demoed without the .NET API up.
  if (env.enableMocks) {
    const { worker } = await import('./test/browser')
    await worker.start({ onUnhandledRequest: 'bypass' })
  }

  const container = document.getElementById('root')
  if (!container) throw new Error('Root element #root is missing from index.html.')

  createRoot(container).render(
    <StrictMode>
      <App />
    </StrictMode>,
  )
}

void bootstrap()
