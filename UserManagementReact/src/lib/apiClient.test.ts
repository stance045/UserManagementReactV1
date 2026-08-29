import { HttpResponse, http } from 'msw'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { server } from '@/test/server'
import { makeAuthResponse } from '@/test/fixtures'
import { apiClient, setSessionExpiredHandler } from './apiClient'
import { tokenStorage } from './tokenStorage'

const BASE = '/api/v1'

describe('apiClient refresh interceptor', () => {
  beforeEach(() => {
    tokenStorage.setAccessToken('expired-token', new Date(Date.now() + 60_000).toISOString())
    tokenStorage.setRefreshToken('refresh-me')
  })

  it('refreshes once on 401 and replays the original request', async () => {
    let attempts = 0
    let refreshCalls = 0

    server.use(
      http.get(`${BASE}/users/me`, ({ request }) => {
        attempts += 1
        const auth = request.headers.get('Authorization')
        // The first call carries the stale token; only the replay has the new one.
        if (auth === 'Bearer test-access-token') return HttpResponse.json({ id: 'ok' })
        return HttpResponse.json({ title: 'Unauthorized.' }, { status: 401 })
      }),
      http.post(`${BASE}/auth/refresh-token`, () => {
        refreshCalls += 1
        return HttpResponse.json(makeAuthResponse())
      }),
    )

    const { data } = await apiClient.get('/users/me')

    expect(data).toEqual({ id: 'ok' })
    expect(attempts).toBe(2)
    expect(refreshCalls).toBe(1)
    expect(tokenStorage.getAccessToken()).toBe('test-access-token')
  })

  it('coalesces concurrent 401s onto a single refresh call', async () => {
    let refreshCalls = 0

    server.use(
      http.get(`${BASE}/users`, ({ request }) =>
        request.headers.get('Authorization') === 'Bearer test-access-token'
          ? HttpResponse.json({ items: [] })
          : HttpResponse.json({ title: 'Unauthorized.' }, { status: 401 }),
      ),
      http.post(`${BASE}/auth/refresh-token`, async () => {
        refreshCalls += 1
        await new Promise((resolve) => setTimeout(resolve, 20))
        return HttpResponse.json(makeAuthResponse())
      }),
    )

    await Promise.all([apiClient.get('/users'), apiClient.get('/users'), apiClient.get('/users')])

    // Without coalescing this would be 3, and the API would see token reuse.
    expect(refreshCalls).toBe(1)
  })

  it('gives up and clears the session when the refresh itself fails', async () => {
    const onExpired = vi.fn()
    setSessionExpiredHandler(onExpired)

    server.use(
      http.get(`${BASE}/users/me`, () =>
        HttpResponse.json({ title: 'Unauthorized.' }, { status: 401 }),
      ),
      http.post(`${BASE}/auth/refresh-token`, () =>
        HttpResponse.json({ title: 'Unauthorized.' }, { status: 401 }),
      ),
    )

    await expect(apiClient.get('/users/me')).rejects.toThrow()

    expect(onExpired).toHaveBeenCalledOnce()
    expect(tokenStorage.getAccessToken()).toBeNull()
    expect(tokenStorage.getRefreshToken()).toBeNull()

    setSessionExpiredHandler(() => {})
  })

  it('does not try to refresh a failed sign-in', async () => {
    let refreshCalls = 0

    server.use(
      http.post(`${BASE}/auth/login`, () =>
        HttpResponse.json({ title: 'Unauthorized.', detail: 'Bad credentials.' }, { status: 401 }),
      ),
      http.post(`${BASE}/auth/refresh-token`, () => {
        refreshCalls += 1
        return HttpResponse.json(makeAuthResponse())
      }),
    )

    await expect(
      apiClient.post('/auth/login', { email: 'a@b.c', password: 'wrong' }),
    ).rejects.toThrow()

    expect(refreshCalls).toBe(0)
  })

  it('attaches the bearer token to outgoing requests', async () => {
    let seen: string | null = null

    server.use(
      http.get(`${BASE}/users/me`, ({ request }) => {
        seen = request.headers.get('Authorization')
        return HttpResponse.json({})
      }),
    )

    await apiClient.get('/users/me')
    expect(seen).toBe('Bearer expired-token')
  })
})
