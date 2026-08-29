import { AxiosError, AxiosHeaders } from 'axios'
import { describe, expect, it } from 'vitest'
import { ApiError, mapValidationErrors, toApiError } from './apiError'

function axiosErrorWith(status: number, data: unknown) {
  const config = { headers: new AxiosHeaders() }
  return new AxiosError('Request failed', String(status), config, null, {
    status,
    statusText: '',
    data,
    headers: {},
    config,
  })
}

describe('toApiError', () => {
  it('prefers ProblemDetails.detail over title', () => {
    const error = toApiError(
      axiosErrorWith(409, { title: 'Conflict.', detail: 'That email is already in use.' }),
    )

    expect(error).toBeInstanceOf(ApiError)
    expect(error.message).toBe('That email is already in use.')
    expect(error.isConflict).toBe(true)
  })

  it('falls back to title when there is no detail', () => {
    expect(toApiError(axiosErrorWith(404, { title: 'Resource not found.' })).message).toBe(
      'Resource not found.',
    )
  })

  it('carries validation errors through', () => {
    const error = toApiError(
      axiosErrorWith(400, {
        title: 'One or more validation errors occurred.',
        errors: { Email: ['Email must be a valid email address.'] },
      }),
    )

    expect(error.isValidation).toBe(true)
    expect(error.errors?.Email?.[0]).toBe('Email must be a valid email address.')
  })

  it('uses a human message when the server sends no body at all', () => {
    const error = toApiError(axiosErrorWith(0, undefined))
    expect(error.message).toMatch(/cannot reach the server/i)
  })

  it('passes an existing ApiError straight through', () => {
    const original = new ApiError('boom', 500)
    expect(toApiError(original)).toBe(original)
  })
})

describe('mapValidationErrors', () => {
  const fields = ['firstName', 'lastName', 'email'] as const

  it('lower-cases the leading PascalCase segment onto a known field', () => {
    const { fieldErrors, formErrors } = mapValidationErrors(
      { FirstName: ['First name is required.'] },
      fields,
    )

    expect(fieldErrors.firstName).toBe('First name is required.')
    expect(formErrors).toHaveLength(0)
  })

  it('strips indexers and JSON-path prefixes', () => {
    const { fieldErrors } = mapValidationErrors(
      { 'Roles[0]': ['Role names cannot be blank.'], '$.email': ['Bad email.'] },
      ['roles', 'email'] as const,
    )

    expect(fieldErrors.roles).toBe('Role names cannot be blank.')
    expect(fieldErrors.email).toBe('Bad email.')
  })

  it('keeps unmatched keys as form-level errors rather than dropping them', () => {
    const { fieldErrors, formErrors } = mapValidationErrors(
      { SomethingElse: ['Unexpected problem.'] },
      fields,
    )

    expect(fieldErrors).toEqual({})
    expect(formErrors).toEqual(['Unexpected problem.'])
  })

  it('returns empty results when there are no errors', () => {
    expect(mapValidationErrors(undefined, fields)).toEqual({ fieldErrors: {}, formErrors: [] })
  })
})
