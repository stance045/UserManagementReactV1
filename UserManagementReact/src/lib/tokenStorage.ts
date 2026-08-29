/**
 * Token custody.
 *
 * The access token lives in memory only: a module-scoped variable is unreachable from
 * a stored-XSS payload that runs after page load and dies with the tab.
 *
 * TRADEOFF — the refresh token goes to `localStorage`. The API returns it in the
 * `AuthResponse` body rather than an httpOnly cookie (see `AuthController.Login`),
 * so the browser cannot keep it out of JavaScript's reach. Without persisting it a
 * hard refresh would sign the user out. If the API is ever changed to set an
 * httpOnly + SameSite cookie, delete this file's `localStorage` half and switch the
 * refresh call to `withCredentials: true`.
 */
const REFRESH_TOKEN_KEY = 'um.refreshToken'

let accessToken: string | null = null
let accessTokenExpiresAt: number | null = null

export const tokenStorage = {
  getAccessToken: () => accessToken,

  setAccessToken(token: string | null, expiresAt?: string | null) {
    accessToken = token
    accessTokenExpiresAt = expiresAt ? Date.parse(expiresAt) : null
  },

  /** True once the access token is within `skewMs` of expiry, or already gone. */
  isAccessTokenExpired(skewMs = 5_000) {
    if (!accessToken) return true
    if (accessTokenExpiresAt === null) return false
    return Date.now() >= accessTokenExpiresAt - skewMs
  },

  getRefreshToken(): string | null {
    try {
      return localStorage.getItem(REFRESH_TOKEN_KEY)
    } catch {
      // Private mode or blocked site data — degrade to a session-only login.
      return null
    }
  },

  setRefreshToken(token: string | null) {
    try {
      if (token) localStorage.setItem(REFRESH_TOKEN_KEY, token)
      else localStorage.removeItem(REFRESH_TOKEN_KEY)
    } catch {
      /* nothing we can do; the in-memory access token still works for this tab */
    }
  },

  clear() {
    accessToken = null
    accessTokenExpiresAt = null
    this.setRefreshToken(null)
  },
}
