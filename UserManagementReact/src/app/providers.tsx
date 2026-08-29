import { useState } from 'react'
import { QueryClientProvider } from '@tanstack/react-query'
import { BrowserRouter } from 'react-router-dom'
import { createQueryClient } from '@/lib/queryClient'
import { ToastProvider } from '@/components/ui/Toast'
import { AuthProvider } from '@/features/auth/AuthProvider'
import { ErrorBoundary } from './ErrorBoundary'

/**
 * Provider order matters: `AuthProvider` calls `useQueryClient` (to clear caches on
 * sign-out) and `useToast` is used from inside mutations, so both must sit within
 * their providers.
 */
export function AppProviders({ children }: { children: React.ReactNode }) {
  // One client per app instance — created in state so StrictMode's double render
  // does not throw the cache away.
  const [queryClient] = useState(createQueryClient)

  return (
    <ErrorBoundary>
      <QueryClientProvider client={queryClient}>
        <ToastProvider>
          <BrowserRouter>
            <AuthProvider>{children}</AuthProvider>
          </BrowserRouter>
        </ToastProvider>
      </QueryClientProvider>
    </ErrorBoundary>
  )
}
