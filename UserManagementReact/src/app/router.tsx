import { lazy, Suspense } from 'react'
import { Navigate, Route, Routes } from 'react-router-dom'
import { AppLayout } from '@/components/layout/AppLayout'
import { PageSpinner } from '@/components/ui/States'
import { ErrorBoundary } from '@/app/ErrorBoundary'
import { ProtectedRoute } from '@/routes/ProtectedRoute'
import { PublicOnlyRoute } from '@/routes/PublicOnlyRoute'
import { RoleRoute } from '@/routes/RoleRoute'
import { ROLES } from '@/types/api'

// Every route is its own chunk, so the login screen does not ship the admin table.
const LoginPage = lazy(() => import('@/features/auth/LoginPage'))
const RegisterPage = lazy(() => import('@/features/auth/RegisterPage'))
const UsersPage = lazy(() => import('@/features/users/UsersPage'))
const UserFormPage = lazy(() => import('@/features/users/UserFormPage'))
const ProfilePage = lazy(() => import('@/features/profile/ProfilePage'))
const NotFoundPage = lazy(() => import('@/app/pages/NotFoundPage'))
const ForbiddenPage = lazy(() => import('@/app/pages/ForbiddenPage'))

/** Wraps each route element so a crash is contained to that route. */
function Guarded({ children }: { children: React.ReactNode }) {
  return (
    <ErrorBoundary>
      <Suspense fallback={<PageSpinner />}>{children}</Suspense>
    </ErrorBoundary>
  )
}

export function AppRouter() {
  return (
    <Routes>
      {/* Public — bounced away once a session exists. */}
      <Route element={<PublicOnlyRoute />}>
        <Route
          path="/login"
          element={
            <Guarded>
              <LoginPage />
            </Guarded>
          }
        />
        <Route
          path="/register"
          element={
            <Guarded>
              <RegisterPage />
            </Guarded>
          }
        />
      </Route>

      {/* Everything below needs a session. */}
      <Route element={<ProtectedRoute />}>
        <Route element={<AppLayout />}>
          <Route index element={<Navigate to="/profile" replace />} />

          <Route
            path="/profile"
            element={
              <Guarded>
                <ProfilePage />
              </Guarded>
            }
          />

          {/* Admin-only. The API rejects these calls regardless of what renders. */}
          <Route element={<RoleRoute roles={[ROLES.Admin]} />}>
            <Route
              path="/users"
              element={
                <Guarded>
                  <UsersPage />
                </Guarded>
              }
            />
            <Route
              path="/users/new"
              element={
                <Guarded>
                  <UserFormPage />
                </Guarded>
              }
            />
            <Route
              path="/users/:id"
              element={
                <Guarded>
                  <UserFormPage />
                </Guarded>
              }
            />
          </Route>

          <Route
            path="/403"
            element={
              <Guarded>
                <ForbiddenPage />
              </Guarded>
            }
          />
        </Route>
      </Route>

      <Route
        path="*"
        element={
          <Guarded>
            <NotFoundPage />
          </Guarded>
        }
      />
    </Routes>
  )
}
