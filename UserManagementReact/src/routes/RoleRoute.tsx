import { Navigate, Outlet } from 'react-router-dom'
import { PageSpinner } from '@/components/ui/States'
import { useAuth } from '@/features/auth/useAuth'

export interface RoleRouteProps {
  /** The user needs at least one of these. */
  roles: string[]
}

/** Role gate layered on top of `ProtectedRoute`. Cosmetic — the API is the authority. */
export function RoleRoute({ roles }: RoleRouteProps) {
  const { isAuthenticated, isInitialising, hasRole } = useAuth()

  if (isInitialising) return <PageSpinner label="Checking permissions" />
  if (!isAuthenticated) return <Navigate to="/login" replace />
  if (!hasRole(...roles)) return <Navigate to="/403" replace />

  return <Outlet />
}
