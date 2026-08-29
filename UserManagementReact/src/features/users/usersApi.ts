import { apiClient } from '@/lib/apiClient'
import { toApiError } from '@/lib/apiError'
import type {
  CreateUserRequest,
  PagedResult,
  UpdateProfileRequest,
  UpdateUserRequest,
  UpdateUserStatusRequest,
  UserDto,
  UserQueryParameters,
} from '@/types/api'

/**
 * `UserQueryParameters` binds from the query string on the server, so undefined values
 * must be omitted rather than sent as empty — `isActive=` would fail model binding.
 */
function toQueryString(params: UserQueryParameters): Record<string, string | number | boolean> {
  const query: Record<string, string | number | boolean> = {
    pageNumber: params.pageNumber,
    pageSize: params.pageSize,
  }

  if (params.search) query.search = params.search
  if (params.role) query.role = params.role
  if (params.isActive !== undefined) query.isActive = params.isActive
  if (params.sortBy) query.sortBy = params.sortBy
  if (params.sortOrder) query.sortOrder = params.sortOrder

  return query
}

export const usersApi = {
  async list(params: UserQueryParameters, signal?: AbortSignal): Promise<PagedResult<UserDto>> {
    try {
      const { data } = await apiClient.get<PagedResult<UserDto>>('/users', {
        params: toQueryString(params),
        signal,
      })
      return data
    } catch (error) {
      throw toApiError(error)
    }
  },

  async getById(id: string, signal?: AbortSignal): Promise<UserDto> {
    try {
      const { data } = await apiClient.get<UserDto>(`/users/${id}`, { signal })
      return data
    } catch (error) {
      throw toApiError(error)
    }
  },

  async create(request: CreateUserRequest): Promise<UserDto> {
    try {
      const { data } = await apiClient.post<UserDto>('/users', request)
      return data
    } catch (error) {
      throw toApiError(error)
    }
  },

  async update(id: string, request: UpdateUserRequest): Promise<UserDto> {
    try {
      const { data } = await apiClient.put<UserDto>(`/users/${id}`, request)
      return data
    } catch (error) {
      throw toApiError(error)
    }
  },

  async updateStatus(id: string, request: UpdateUserStatusRequest): Promise<UserDto> {
    try {
      const { data } = await apiClient.patch<UserDto>(`/users/${id}/status`, request)
      return data
    } catch (error) {
      throw toApiError(error)
    }
  },

  async remove(id: string): Promise<void> {
    try {
      await apiClient.delete(`/users/${id}`)
    } catch (error) {
      throw toApiError(error)
    }
  },

  /* ------------------------------------------------------------ self ----- */

  async getProfile(signal?: AbortSignal): Promise<UserDto> {
    try {
      const { data } = await apiClient.get<UserDto>('/users/me', { signal })
      return data
    } catch (error) {
      throw toApiError(error)
    }
  },

  async updateProfile(request: UpdateProfileRequest): Promise<UserDto> {
    try {
      const { data } = await apiClient.put<UserDto>('/users/me', request)
      return data
    } catch (error) {
      throw toApiError(error)
    }
  },
}
