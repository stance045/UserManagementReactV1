import axios from 'axios'
import type { ProblemDetails } from '@/types/api'

/**
 * A normalised failure. Everything the UI shows about an error comes from here, so no
 * component has to know about axios or about the API's RFC 7807 body shape.
 */
export class ApiError extends Error {
  readonly status: number
  /** Validation failures keyed by the API's PascalCase property name. */
  readonly errors?: Record<string, string[]>
  readonly traceId?: string

  constructor(
    message: string,
    status: number,
    errors?: Record<string, string[]>,
    traceId?: string,
  ) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.errors = errors
    this.traceId = traceId
  }

  get isValidation() {
    return this.status === 400 && !!this.errors
  }

  get isUnauthorized() {
    return this.status === 401
  }

  get isForbidden() {
    return this.status === 403
  }

  get isNotFound() {
    return this.status === 404
  }

  get isConflict() {
    return this.status === 409
  }
}

const STATUS_FALLBACKS: Record<number, string> = {
  0: 'Cannot reach the server. Check your connection and try again.',
  400: 'The request was rejected. Please review the highlighted fields.',
  401: 'Your session has expired. Please sign in again.',
  403: 'You do not have permission to do that.',
  404: 'We could not find what you were looking for.',
  409: 'That conflicts with an existing record.',
  429: 'Too many attempts. Please wait a moment and try again.',
  500: 'Something went wrong on our end. Please try again.',
}

/** Turns anything thrown by axios — or by us — into an `ApiError`. */
export function toApiError(error: unknown): ApiError {
  if (error instanceof ApiError) return error

  if (axios.isAxiosError(error)) {
    const status = error.response?.status ?? 0
    const problem = error.response?.data as ProblemDetails | string | undefined

    if (problem && typeof problem === 'object') {
      // `detail` carries the specific reason; `title` is the generic category.
      const message =
        problem.detail?.trim() || problem.title?.trim() || STATUS_FALLBACKS[status] || error.message
      return new ApiError(message, status, problem.errors, problem.traceId)
    }

    return new ApiError(STATUS_FALLBACKS[status] ?? error.message, status)
  }

  const message = error instanceof Error ? error.message : 'An unexpected error occurred.'
  return new ApiError(message, 0)
}

/**
 * Re-keys ProblemDetails `errors` onto the form's own field names.
 *
 * The API emits `"FirstName"` / `"Roles[0]"`; react-hook-form wants `"firstName"`.
 * Anything that does not match a known field is returned under `_form` so it still
 * gets shown rather than silently dropped.
 */
export function mapValidationErrors<TField extends string>(
  errors: Record<string, string[]> | undefined,
  fields: readonly TField[],
): { fieldErrors: Partial<Record<TField, string>>; formErrors: string[] } {
  const fieldErrors: Partial<Record<TField, string>> = {}
  const formErrors: string[] = []

  if (!errors) return { fieldErrors, formErrors }

  for (const [rawKey, messages] of Object.entries(errors)) {
    const message = messages?.[0]
    if (!message) continue

    // "Roles[0]" and "$.firstName" both reduce to their leading property name.
    const key = rawKey.replace(/^\$\./, '').split(/[.[]/)[0] ?? rawKey
    const normalised = key.charAt(0).toLowerCase() + key.slice(1)
    const match = fields.find((field) => field.toLowerCase() === normalised.toLowerCase())

    if (match) fieldErrors[match] = message
    else formErrors.push(message)
  }

  return { fieldErrors, formErrors }
}
