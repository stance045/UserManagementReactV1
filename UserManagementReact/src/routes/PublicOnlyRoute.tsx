import { Navigate, Outlet } from 'react-router-dom'
import { PageSpinner } from '@/components/ui/States'
import { useAuth } from '@/features/auth/useAuth'

/** Keeps a signed-in user off `/login` and `/register`. */
export function PublicOnlyRoute() {
  const { isAuthenticated, isInitialising, isAdmin } = useAuth()

  if (isInitialising) return <PageSpinner label="Restoring your session" />
  if (isAuthenticated) return <Navigate to={isAdmin ? '/users' : '/profile'} replace />

  return <Outlet />
}
