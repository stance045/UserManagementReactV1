import type { Page, Route } from '@playwright/test'

export const ADMIN_EMAIL = 'grace@example.com'
export const PASSWORD = 'Password1!'

const ADMIN_ID = '00000000-0000-0000-0000-0000000000a1'

interface User {
  id: string
  firstName: string
  lastName: string
  fullName: string
  email: string
  isActive: boolean
  roles: string[]
  createdAt: string
  updatedAt: string | null
}

function seed(): User[] {
  const admin: User = {
    id: ADMIN_ID,
    firstName: 'Grace',
    lastName: 'Hopper',
    fullName: 'Grace Hopper',
    email: ADMIN_EMAIL,
    isActive: true,
    roles: ['Admin'],
    createdAt: '2026-01-01T08:00:00Z',
    updatedAt: null,
  }

  const rest = Array.from({ length: 14 }, (_, index) => ({
    id: `00000000-0000-0000-0000-${String(index + 1).padStart(12, '0')}`,
    firstName: `User${index + 1}`,
    lastName: 'Test',
    fullName: `User${index + 1} Test`,
    email: `user${index + 1}@example.com`,
    isActive: index % 3 !== 0,
    roles: ['User'],
    // Descending createdAt is the default sort, so User1 must be the newest to
    // land at the top of page one.
    createdAt: new Date(Date.UTC(2026, 1, 20 - index, 9)).toISOString(),
    updatedAt: null,
  }))

  return [admin, ...rest]
}

function json(route: Route, body: unknown, status = 200) {
  return route.fulfill({
    status,
    contentType: 'application/json',
    body: JSON.stringify(body),
  })
}

function problem(route: Route, status: number, title: string, detail?: string) {
  return route.fulfill({
    status,
    contentType: 'application/problem+json',
    body: JSON.stringify({ status, title, detail, traceId: 'e2e' }),
  })
}

/**
 * Intercepts `/api/v1/**` with a tiny in-memory API. Keeps the E2E suite hermetic —
 * no database, no seeded accounts, no shared state between runs.
 */
export async function installApiMocks(page: Page) {
  let users = seed()

  const tokens = {
    accessToken: 'e2e-access-token',
    refreshToken: 'e2e-refresh-token',
    accessTokenExpiresAt: new Date(Date.now() + 15 * 60_000).toISOString(),
    tokenType: 'Bearer',
  }

  await page.route('**/api/v1/**', async (route) => {
    const request = route.request()
    const url = new URL(request.url())
    const path = url.pathname.replace('/api/v1', '')
    const method = request.method()

    /* ------------------------------------------------------------ auth -- */

    if (path === '/auth/login' && method === 'POST') {
      const body = request.postDataJSON() as { email: string; password: string }
      if (body.password !== PASSWORD) {
        return problem(route, 401, 'Unauthorized.', 'Invalid email or password.')
      }
      const user = users.find((item) => item.email === body.email) ?? users[0]!
      return json(route, { ...tokens, user })
    }

    if (path === '/auth/register' && method === 'POST') {
      const body = request.postDataJSON() as {
        firstName: string
        lastName: string
        email: string
      }
      if (users.some((item) => item.email === body.email)) {
        return problem(route, 409, 'Conflict.', 'That email address is already registered.')
      }
      const created: User = {
        id: crypto.randomUUID(),
        firstName: body.firstName,
        lastName: body.lastName,
        fullName: `${body.firstName} ${body.lastName}`,
        email: body.email,
        isActive: true,
        roles: ['User'],
        createdAt: new Date().toISOString(),
        updatedAt: null,
      }
      users.push(created)
      return json(route, { ...tokens, user: created })
    }

    if (path === '/auth/refresh-token' && method === 'POST') {
      return json(route, { ...tokens, user: users[0]! })
    }

    if (path === '/auth/logout' && method === 'POST') {
      return route.fulfill({ status: 204, body: '' })
    }

    /* -------------------------------------------------------------- me -- */

    if (path === '/users/me' && method === 'GET') return json(route, users[0]!)

    if (path === '/users/me' && method === 'PUT') {
      const body = request.postDataJSON() as { firstName: string; lastName: string }
      users[0] = {
        ...users[0]!,
        ...body,
        fullName: `${body.firstName} ${body.lastName}`,
        updatedAt: new Date().toISOString(),
      }
      return json(route, users[0])
    }

    /* ----------------------------------------------------------- users -- */

    if (path === '/users' && method === 'GET') {
      const search = url.searchParams.get('search')?.toLowerCase()
      const role = url.searchParams.get('role')
      const isActive = url.searchParams.get('isActive')
      const pageNumber = Number(url.searchParams.get('pageNumber') ?? 1)
      const pageSize = Number(url.searchParams.get('pageSize') ?? 10)
      const sortBy = url.searchParams.get('sortBy') ?? 'createdAt'
      const descending = url.searchParams.get('sortOrder') !== 'asc'

      let filtered = users
      if (search) {
        filtered = filtered.filter((user) =>
          [user.firstName, user.lastName, user.email].some((field) =>
            field.toLowerCase().includes(search),
          ),
        )
      }
      if (role) filtered = filtered.filter((user) => user.roles.includes(role))
      if (isActive !== null)
        filtered = filtered.filter((user) => String(user.isActive) === isActive)

      const sorted = [...filtered].sort((a, b) => {
        const left = String(a[sortBy as keyof User] ?? '')
        const right = String(b[sortBy as keyof User] ?? '')
        return descending ? right.localeCompare(left) : left.localeCompare(right)
      })

      const totalCount = sorted.length
      const totalPages = Math.ceil(totalCount / pageSize)

      return json(route, {
        items: sorted.slice((pageNumber - 1) * pageSize, pageNumber * pageSize),
        totalCount,
        pageNumber,
        pageSize,
        totalPages,
        hasPreviousPage: pageNumber > 1,
        hasNextPage: pageNumber < totalPages,
      })
    }

    if (path === '/users' && method === 'POST') {
      const body = request.postDataJSON() as {
        firstName: string
        lastName: string
        email: string
        roles: string[]
      }
      if (users.some((item) => item.email === body.email)) {
        return problem(route, 409, 'Conflict.', 'That email address is already in use.')
      }
      const created: User = {
        id: crypto.randomUUID(),
        firstName: body.firstName,
        lastName: body.lastName,
        fullName: `${body.firstName} ${body.lastName}`,
        email: body.email,
        isActive: true,
        roles: body.roles?.length ? body.roles : ['User'],
        createdAt: new Date().toISOString(),
        updatedAt: null,
      }
      users.unshift(created)
      return json(route, created, 201)
    }

    const idMatch = /^\/users\/([^/]+)(\/status)?$/.exec(path)
    if (idMatch) {
      const id = idMatch[1]!
      const index = users.findIndex((item) => item.id === id)
      if (index === -1) return problem(route, 404, 'Resource not found.', 'No such user.')

      if (method === 'GET') return json(route, users[index]!)

      if (method === 'PUT') {
        const body = request.postDataJSON() as {
          firstName: string
          lastName: string
          email: string
        }
        users[index] = {
          ...users[index]!,
          ...body,
          fullName: `${body.firstName} ${body.lastName}`,
          updatedAt: new Date().toISOString(),
        }
        return json(route, users[index])
      }

      if (method === 'PATCH') {
        const body = request.postDataJSON() as { isActive: boolean }
        users[index] = { ...users[index]!, isActive: body.isActive }
        return json(route, users[index])
      }

      if (method === 'DELETE') {
        users = users.filter((item) => item.id !== id)
        return route.fulfill({ status: 204, body: '' })
      }
    }

    return problem(route, 404, 'Resource not found.', `No mock for ${method} ${path}`)
  })
}
