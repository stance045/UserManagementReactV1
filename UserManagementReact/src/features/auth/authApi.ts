import { apiClient } from '@/lib/apiClient'
import { toApiError } from '@/lib/apiError'
import type { AuthResponse, LoginRequest, RefreshTokenRequest, RegisterRequest } from '@/types/api'

/** Thin, typed wrapper over `api/v1/auth`. Every rejection is already an `ApiError`. */
export const authApi = {
  async login(request: LoginRequest): Promise<AuthResponse> {
    try {
      const { data } = await apiClient.post<AuthResponse>('/auth/login', request)
      return data
    } catch (error) {
      throw toApiError(error)
    }
  },

  async register(request: RegisterRequest): Promise<AuthResponse> {
    try {
      const { data } = await apiClient.post<AuthResponse>('/auth/register', request)
      return data
    } catch (error) {
      throw toApiError(error)
    }
  },

  async logout(request: RefreshTokenRequest): Promise<void> {
    try {
      await apiClient.post('/auth/logout', request)
    } catch (error) {
      throw toApiError(error)
    }
  },
}
