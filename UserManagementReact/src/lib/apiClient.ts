import axios, { type AxiosError, type AxiosInstance, type InternalAxiosRequestConfig } from 'axios'
import { env } from './env'
import { tokenStorage } from './tokenStorage'
import type { AuthResponse } from '@/types/api'

/** Marks a request we have already retried once, so a second 401 is terminal. */
interface RetriableConfig extends InternalAxiosRequestConfig {
  _retried?: boolean
  /** Set on the refresh call itself so the interceptor never recurses into it. */
  _skipAuthRefresh?: boolean
}

export const apiClient: AxiosInstance = axios.create({
  baseURL: env.apiUrl,
  headers: { 'Content-Type': 'application/json' },
  timeout: 30_000,
})

/**
 * Called when the session cannot be recovered. `AuthProvider` registers the real
 * handler; until then we only clear tokens.
 */
let onSessionExpired: () => void = () => {}

export function setSessionExpiredHandler(handler: () => void) {
  onSessionExpired = handler
}

/* -------------------------------------------------------------- request ---- */

apiClient.interceptors.request.use((config) => {
  const token = tokenStorage.getAccessToken()
  if (token && !(config as RetriableConfig)._skipAuthRefresh) {
    config.headers.set('Authorization', `Bearer ${token}`)
  }
  return config
})

/* ------------------------------------------------------------- response ---- */

/**
 * A single in-flight refresh, shared by every request that 401s while it runs.
 * Without this, five parallel table requests would fire five refreshes and — because
 * the API rotates refresh tokens — four of them would be replaying a revoked token,
 * which the server treats as reuse and hard-fails.
 */
let refreshInFlight: Promise<string> | null = null

async function refreshAccessToken(): Promise<string> {
  const refreshToken = tokenStorage.getRefreshToken()
  if (!refreshToken) throw new Error('No refresh token available.')

  const { data } = await axios.post<AuthResponse>(
    `${env.apiUrl}/auth/refresh-token`,
    { refreshToken },
    { headers: { 'Content-Type': 'application/json' }, timeout: 30_000 },
  )

  tokenStorage.setAccessToken(data.accessToken, data.accessTokenExpiresAt)
  tokenStorage.setRefreshToken(data.refreshToken)
  return data.accessToken
}

/** Coalesces concurrent refresh attempts onto one network call. */
export function refreshSession(): Promise<string> {
  refreshInFlight ??= refreshAccessToken().finally(() => {
    refreshInFlight = null
  })
  return refreshInFlight
}

apiClient.interceptors.response.use(
  (response) => response,
  async (error: AxiosError) => {
    const config = error.config as RetriableConfig | undefined

    const shouldRefresh =
      error.response?.status === 401 &&
      config &&
      !config._retried &&
      !config._skipAuthRefresh &&
      // A failed sign-in is a wrong password, not an expired session.
      !config.url?.includes('/auth/login') &&
      !config.url?.includes('/auth/register') &&
      !config.url?.includes('/auth/refresh-token') &&
      tokenStorage.getRefreshToken()

    if (!shouldRefresh) return Promise.reject(error)

    config._retried = true

    try {
      const token = await refreshSession()
      config.headers.set('Authorization', `Bearer ${token}`)
      return await apiClient.request(config)
    } catch {
      tokenStorage.clear()
      onSessionExpired()
      return Promise.reject(error)
    }
  },
)
