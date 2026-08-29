import { createContext } from 'react'
import type { LoginRequest, RegisterRequest, UserDto } from '@/types/api'

export interface AuthContextValue {
  user: UserDto | null
  isAuthenticated: boolean
  /** True only while the initial silent-refresh is deciding whether a session exists. */
  isInitialising: boolean
  login: (request: LoginRequest) => Promise<UserDto>
  register: (request: RegisterRequest) => Promise<UserDto>
  logout: () => Promise<void>
  hasRole: (...roles: string[]) => boolean
  isAdmin: boolean
  /** Keeps the header in sync after a self-service profile edit. */
  setUser: (user: UserDto) => void
}

export const AuthContext = createContext<AuthContextValue | null>(null)
