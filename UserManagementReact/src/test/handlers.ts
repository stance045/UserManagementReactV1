import { HttpResponse, http } from 'msw'
import { ROLES, type PagedResult, type UserDto } from '@/types/api'
import { adminUser, makeAuthResponse, makeUsers } from './fixtures'

// Matches the dev default in .env.example; tests import `env.apiUrl` indirectly.
const BASE = '/api/v1'

/** In-memory store so mutation tests can observe their own writes. */
let store: UserDto[] = makeUsers(23)

export function resetStore(users: UserDto[] = makeUsers(23)) {
  store = [...users]
}

export function getStore() {
  return store
}

function problem(
  status: number,
  title: string,
  detail?: string,
  errors?: Record<string, string[]>,
) {
  return HttpResponse.json(
    { status, title, detail, errors, traceId: 'test-trace' },
    { status, headers: { 'Content-Type': 'application/problem+json' } },
  )
}

export const handlers = [
  /* ------------------------------------------------------------- auth ---- */

  http.post(`${BASE}/auth/login`, async ({ request }) => {
    const body = (await request.json()) as { email: string; password: string }

    if (body.password === 'wrong') {
      return problem(401, 'Unauthorized.', 'Invalid email or password.')
    }

    const user = store.find((item) => item.email === body.email) ?? adminUser
    return HttpResponse.json(makeAuthResponse(user))
  }),

  http.post(`${BASE}/auth/register`, async ({ request }) => {
    const body = (await request.json()) as { email: string; firstName: string; lastName: string }

    if (store.some((item) => item.email === body.email)) {
      return problem(409, 'Conflict.', 'That email address is already registered.')
    }

    const created: UserDto = {
      id: crypto.randomUUID(),
      firstName: body.firstName,
      lastName: body.lastName,
      fullName: `${body.firstName} ${body.lastName}`,
      email: body.email,
      isActive: true,
      roles: [ROLES.User],
      createdAt: new Date().toISOString(),
      updatedAt: null,
    }
    store.push(created)
    return HttpResponse.json(makeAuthResponse(created))
  }),

  http.post(`${BASE}/auth/refresh-token`, () => HttpResponse.json(makeAuthResponse())),

  http.post(`${BASE}/auth/logout`, () => new HttpResponse(null, { status: 204 })),

  /* -------------------------------------------------------------- me ----- */

  http.get(`${BASE}/users/me`, () => HttpResponse.json(adminUser)),

  http.put(`${BASE}/users/me`, async ({ request }) => {
    const body = (await request.json()) as { firstName: string; lastName: string }
    return HttpResponse.json({
      ...adminUser,
      ...body,
      fullName: `${body.firstName} ${body.lastName}`,
      updatedAt: new Date().toISOString(),
    })
  }),

  /* ----------------------------------------------------------- users ----- */

  http.get(`${BASE}/users`, ({ request }) => {
    const url = new URL(request.url)
    const search = url.searchParams.get('search')?.toLowerCase()
    const role = url.searchParams.get('role')
    const isActive = url.searchParams.get('isActive')
    const pageNumber = Number(url.searchParams.get('pageNumber') ?? 1)
    const pageSize = Number(url.searchParams.get('pageSize') ?? 10)
    const sortBy = url.searchParams.get('sortBy') ?? 'createdAt'
    const descending = url.searchParams.get('sortOrder') !== 'asc'

    let filtered = store

    if (search) {
      filtered = filtered.filter((user) =>
        [user.firstName, user.lastName, user.email].some((field) =>
          field.toLowerCase().includes(search),
        ),
      )
    }
    if (role) filtered = filtered.filter((user) => user.roles.includes(role))
    if (isActive !== null) filtered = filtered.filter((user) => String(user.isActive) === isActive)

    const sorted = [...filtered].sort((a, b) => {
      const left = String(a[sortBy as keyof UserDto] ?? '')
      const right = String(b[sortBy as keyof UserDto] ?? '')
      return descending ? right.localeCompare(left) : left.localeCompare(right)
    })

    const totalCount = sorted.length
    const totalPages = Math.ceil(totalCount / pageSize)
    const items = sorted.slice((pageNumber - 1) * pageSize, pageNumber * pageSize)

    const result: PagedResult<UserDto> = {
      items,
      totalCount,
      pageNumber,
      pageSize,
      totalPages,
      hasPreviousPage: pageNumber > 1,
      hasNextPage: pageNumber < totalPages,
    }
    return HttpResponse.json(result)
  }),

  http.get(`${BASE}/users/:id`, ({ params }) => {
    const user = store.find((item) => item.id === params.id)
    return user ? HttpResponse.json(user) : problem(404, 'Resource not found.', 'No such user.')
  }),

  http.post(`${BASE}/users`, async ({ request }) => {
    const body = (await request.json()) as {
      firstName: string
      lastName: string
      email: string
      roles: string[]
    }

    if (store.some((item) => item.email === body.email)) {
      return problem(409, 'Conflict.', 'That email address is already in use.')
    }

    const created: UserDto = {
      id: crypto.randomUUID(),
      firstName: body.firstName,
      lastName: body.lastName,
      fullName: `${body.firstName} ${body.lastName}`,
      email: body.email,
      isActive: true,
      roles: body.roles.length > 0 ? body.roles : [ROLES.User],
      createdAt: new Date().toISOString(),
      updatedAt: null,
    }
    store.unshift(created)
    return HttpResponse.json(created, { status: 201 })
  }),

  http.put(`${BASE}/users/:id`, async ({ params, request }) => {
    const index = store.findIndex((item) => item.id === params.id)
    if (index === -1) return problem(404, 'Resource not found.', 'No such user.')

    const body = (await request.json()) as { firstName: string; lastName: string; email: string }
    const updated: UserDto = {
      ...store[index]!,
      ...body,
      fullName: `${body.firstName} ${body.lastName}`,
      updatedAt: new Date().toISOString(),
    }
    store[index] = updated
    return HttpResponse.json(updated)
  }),

  http.patch(`${BASE}/users/:id/status`, async ({ params, request }) => {
    const index = store.findIndex((item) => item.id === params.id)
    if (index === -1) return problem(404, 'Resource not found.', 'No such user.')

    const body = (await request.json()) as { isActive: boolean }
    const updated: UserDto = { ...store[index]!, isActive: body.isActive }
    store[index] = updated
    return HttpResponse.json(updated)
  }),

  http.delete(`${BASE}/users/:id`, ({ params }) => {
    const index = store.findIndex((item) => item.id === params.id)
    if (index === -1) return problem(404, 'Resource not found.', 'No such user.')

    store.splice(index, 1)
    return new HttpResponse(null, { status: 204 })
  }),
]

export { problem }
