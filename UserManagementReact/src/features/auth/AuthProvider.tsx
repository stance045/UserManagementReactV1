import { useCallback, useEffect, useMemo, useState } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { apiClient, refreshSession, setSessionExpiredHandler } from '@/lib/apiClient'
import { tokenStorage } from '@/lib/tokenStorage'
import {
  ROLES,
  type AuthResponse,
  type LoginRequest,
  type RegisterRequest,
  type UserDto,
} from '@/types/api'
import { authApi } from './authApi'
import { AuthContext, type AuthContextValue } from './auth-context'

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUserState] = useState<UserDto | null>(null)
  const [isInitialising, setIsInitialising] = useState(true)
  const queryClient = useQueryClient()

  const applySession = useCallback((response: AuthResponse) => {
    tokenStorage.setAccessToken(response.accessToken, response.accessTokenExpiresAt)
    tokenStorage.setRefreshToken(response.refreshToken)
    setUserState(response.user)
  }, [])

  const clearSession = useCallback(() => {
    tokenStorage.clear()
    setUserState(null)
    // Cached rows belong to the account that just left; never show them to the next one.
    queryClient.clear()
  }, [queryClient])

  /**
   * On a cold load the access token is gone (it only ever lived in memory) but the
   * refresh token may still be in storage. Trade it for a new pair before rendering
   * any route, so a refresh on `/users` does not bounce through the login screen.
   */
  useEffect(() => {
    let cancelled = false

    async function restore() {
      if (!tokenStorage.getRefreshToken()) {
        if (!cancelled) setIsInitialising(false)
        return
      }

      try {
        await refreshSession()
        const { data } = await apiClient.get<UserDto>('/users/me')
        if (!cancelled) setUserState(data)
      } catch {
        if (!cancelled) tokenStorage.clear()
      } finally {
        if (!cancelled) setIsInitialising(false)
      }
    }

    void restore()
    return () => {
      cancelled = true
    }
  }, [])

  // The axios interceptor cannot reach React state, so it calls back in here.
  useEffect(() => {
    setSessionExpiredHandler(() => {
      setUserState(null)
      queryClient.clear()
    })
    return () => setSessionExpiredHandler(() => {})
  }, [queryClient])

  const login = useCallback(
    async (request: LoginRequest) => {
      const response = await authApi.login(request)
      applySession(response)
      return response.user
    },
    [applySession],
  )

  const register = useCallback(
    async (request: RegisterRequest) => {
      const response = await authApi.register(request)
      applySession(response)
      return response.user
    },
    [applySession],
  )

  const logout = useCallback(async () => {
    const refreshToken = tokenStorage.getRefreshToken()
    try {
      // Best effort: revoking server-side is desirable but must never block sign-out.
      if (refreshToken) await authApi.logout({ refreshToken })
    } catch {
      /* already leaving; nothing useful to show the user */
    } finally {
      clearSession()
    }
  }, [clearSession])

  const hasRole = useCallback(
    (...roles: string[]) =>
      roles.some((role) =>
        user?.roles.some((assigned) => assigned.toLowerCase() === role.toLowerCase()),
      ),
    [user],
  )

  const value: AuthContextValue = useMemo(
    () => ({
      user,
      isAuthenticated: user !== null,
      isInitialising,
      login,
      register,
      logout,
      hasRole,
      isAdmin: hasRole(ROLES.Admin),
      setUser: setUserState,
    }),
    [user, isInitialising, login, register, logout, hasRole],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
