import { ROLES, type AuthResponse, type UserDto } from '@/types/api'

export function makeUser(overrides: Partial<UserDto> = {}): UserDto {
  const firstName = overrides.firstName ?? 'Ada'
  const lastName = overrides.lastName ?? 'Lovelace'

  return {
    id: '11111111-1111-1111-1111-111111111111',
    firstName,
    lastName,
    fullName: `${firstName} ${lastName}`,
    email: 'ada@example.com',
    isActive: true,
    roles: [ROLES.User],
    createdAt: '2026-01-15T09:30:00Z',
    updatedAt: null,
    ...overrides,
    // Keep the derived field honest even when a name is overridden.
    ...(overrides.fullName ? { fullName: overrides.fullName } : {}),
  }
}

export const adminUser = makeUser({
  id: '00000000-0000-0000-0000-0000000000a1',
  firstName: 'Grace',
  lastName: 'Hopper',
  email: 'grace@example.com',
  roles: [ROLES.Admin],
})

/** A deterministic page of users for list-rendering tests. */
export function makeUsers(count: number): UserDto[] {
  return Array.from({ length: count }, (_, index) =>
    makeUser({
      id: `00000000-0000-0000-0000-${String(index + 1).padStart(12, '0')}`,
      firstName: `User${index + 1}`,
      lastName: 'Test',
      email: `user${index + 1}@example.com`,
      isActive: index % 3 !== 0,
      roles: index === 0 ? [ROLES.Admin] : [ROLES.User],
    }),
  )
}

export function makeAuthResponse(user: UserDto = adminUser): AuthResponse {
  return {
    accessToken: 'test-access-token',
    refreshToken: 'test-refresh-token',
    accessTokenExpiresAt: new Date(Date.now() + 15 * 60_000).toISOString(),
    tokenType: 'Bearer',
    user,
  }
}
