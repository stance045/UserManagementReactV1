/**
 * Hand-mirrored from the .NET DTOs in `UserManagement.Application`. The API serialises
 * with the default camelCase policy, so property names match one-for-one.
 *
 * Source of truth:
 *   UserDto                 -> DTOs/Users/UserDto.cs
 *   PagedResult<T>          -> Common/Models/PagedResult.cs
 *   UserQueryParameters     -> Common/Models/UserQueryParameters.cs
 *   AuthResponse et al.     -> DTOs/Auth/*.cs
 */

/** Canonical role names — mirrors `UserManagement.Domain.Constants.RoleNames`. */
export const ROLES = {
  Admin: 'Admin',
  User: 'User',
} as const

export type Role = (typeof ROLES)[keyof typeof ROLES]

export const ALL_ROLES: readonly Role[] = [ROLES.Admin, ROLES.User]

export interface UserDto {
  id: string
  firstName: string
  lastName: string
  fullName: string
  email: string
  isActive: boolean
  roles: string[]
  /** ISO-8601 UTC timestamp. */
  createdAt: string
  updatedAt: string | null
}

export interface PagedResult<T> {
  items: T[]
  totalCount: number
  pageNumber: number
  pageSize: number
  totalPages: number
  hasPreviousPage: boolean
  hasNextPage: boolean
}

/** Fields the API is willing to sort on — see `UserQueryParametersValidator`. */
export const SORTABLE_FIELDS = ['firstName', 'lastName', 'email', 'createdAt', 'isActive'] as const

export type SortField = (typeof SORTABLE_FIELDS)[number]

export type SortOrder = 'asc' | 'desc'

export interface UserQueryParameters {
  search?: string
  role?: string
  isActive?: boolean
  pageNumber: number
  /** The API clamps this to 100. */
  pageSize: number
  sortBy?: SortField
  sortOrder?: SortOrder
}

/* ---------------------------------------------------------------- auth ---- */

export interface AuthResponse {
  accessToken: string
  refreshToken: string
  accessTokenExpiresAt: string
  tokenType: string
  user: UserDto
}

export interface LoginRequest {
  email: string
  password: string
}

export interface RegisterRequest {
  firstName: string
  lastName: string
  email: string
  password: string
  confirmPassword: string
}

export interface RefreshTokenRequest {
  refreshToken: string
}

/* --------------------------------------------------------------- users ---- */

export interface CreateUserRequest {
  firstName: string
  lastName: string
  email: string
  password: string
  roles: string[]
}

export interface UpdateUserRequest {
  firstName: string
  lastName: string
  email: string
}

export interface UpdateUserStatusRequest {
  isActive: boolean
}

export interface UpdateProfileRequest {
  firstName: string
  lastName: string
}

/* --------------------------------------------------------------- errors --- */

/**
 * RFC 7807 body produced by `GlobalExceptionHandlingMiddleware`. `errors` is present
 * only on `ValidationProblemDetails` (400) and is keyed by PascalCase property name.
 */
export interface ProblemDetails {
  type?: string
  title?: string
  status?: number
  detail?: string
  instance?: string
  traceId?: string
  errors?: Record<string, string[]>
}
