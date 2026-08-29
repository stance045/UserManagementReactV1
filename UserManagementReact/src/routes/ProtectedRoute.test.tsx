import { describe, expect, it } from 'vitest'
import { HttpResponse, http } from 'msw'
import { Route, Routes } from 'react-router-dom'
import { screen, waitFor } from '@testing-library/react'
import { renderWithProviders } from '@/test/utils'
import { server } from '@/test/server'
import { makeUser } from '@/test/fixtures'
import { tokenStorage } from '@/lib/tokenStorage'
import { ROLES } from '@/types/api'
import { ProtectedRoute } from './ProtectedRoute'
import { RoleRoute } from './RoleRoute'

function TestRoutes() {
  return (
    <Routes>
      <Route path="/login" element={<h1>Sign in</h1>} />
      <Route path="/403" element={<h1>Forbidden</h1>} />
      <Route element={<ProtectedRoute />}>
        <Route path="/profile" element={<h1>Profile</h1>} />
        <Route element={<RoleRoute roles={[ROLES.Admin]} />}>
          <Route path="/users" element={<h1>Users</h1>} />
        </Route>
      </Route>
    </Routes>
  )
}

describe('route guards', () => {
  it('sends an anonymous visitor to the login screen', async () => {
    renderWithProviders(<TestRoutes />, { route: '/users' })

    expect(await screen.findByRole('heading', { name: 'Sign in' })).toBeInTheDocument()
  })

  it('lets an authenticated admin through to an admin route', async () => {
    // A refresh token in storage is what AuthProvider restores a session from.
    tokenStorage.setRefreshToken('test-refresh-token')

    renderWithProviders(<TestRoutes />, { route: '/users' })

    expect(await screen.findByRole('heading', { name: 'Users' })).toBeInTheDocument()
  })

  it('lets an authenticated user reach a non-admin route', async () => {
    tokenStorage.setRefreshToken('test-refresh-token')

    renderWithProviders(<TestRoutes />, { route: '/profile' })

    expect(await screen.findByRole('heading', { name: 'Profile' })).toBeInTheDocument()
  })

  it('bounces a non-admin off an admin route to 403', async () => {
    tokenStorage.setRefreshToken('test-refresh-token')
    server.use(http.get('/api/v1/users/me', () => HttpResponse.json(makeUser())))

    renderWithProviders(<TestRoutes />, { route: '/users' })

    expect(await screen.findByRole('heading', { name: 'Forbidden' })).toBeInTheDocument()
  })

  it('shows a spinner rather than deciding while the session is being restored', async () => {
    tokenStorage.setRefreshToken('test-refresh-token')

    renderWithProviders(<TestRoutes />, { route: '/users' })

    expect(screen.getByRole('status')).toBeInTheDocument()
    await waitFor(() => expect(screen.getByRole('heading', { name: 'Users' })).toBeInTheDocument())
  })
})
