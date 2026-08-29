import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { PageSpinner } from '@/components/ui/States'
import { useAuth } from '@/features/auth/useAuth'

/**
 * Gate for anything that needs a signed-in user.
 *
 * This is a UX affordance, not a security boundary — the API enforces authorisation
 * on every request regardless of what the client renders.
 */
export function ProtectedRoute() {
  const { isAuthenticated, isInitialising } = useAuth()
  const location = useLocation()

  // Deciding before the silent refresh finishes would sign out every hard reload.
  if (isInitialising) return <PageSpinner label="Restoring your session" />

  if (!isAuthenticated) {
    // Remember where they were headed so login can send them back.
    return <Navigate to="/login" replace state={{ from: location.pathname + location.search }} />
  }

  return <Outlet />
}
