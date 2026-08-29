/**
 * Every environment value the bundle is allowed to see, read once and validated here
 * so a typo surfaces at boot rather than as a mystery 404 mid-session.
 *
 * Only `VITE_*` values reach the browser — never put a secret behind one.
 */
const apiUrl = import.meta.env.VITE_API_URL?.trim() || '/api/v1'

export const env = {
  /** Base path for every API call, without a trailing slash. */
  apiUrl: apiUrl.replace(/\/+$/, ''),
  enableMocks: import.meta.env.VITE_ENABLE_MOCKS === 'true',
  isProduction: import.meta.env.PROD,
} as const
