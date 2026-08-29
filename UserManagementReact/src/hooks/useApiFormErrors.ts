import { useCallback, useState } from 'react'
import type { FieldValues, Path, UseFormSetError } from 'react-hook-form'
import { mapValidationErrors, toApiError, type ApiError } from '@/lib/apiError'

/**
 * Turns a failed mutation into form state: per-field messages where the API named a
 * field we recognise, and a form-level banner for everything else.
 */
export function useApiFormErrors<TValues extends FieldValues>(
  setError: UseFormSetError<TValues>,
  fields: readonly Path<TValues>[],
) {
  const [formError, setFormError] = useState<string | null>(null)

  const clearFormError = useCallback(() => setFormError(null), [])

  const applyError = useCallback(
    (error: unknown) => {
      const apiError: ApiError = toApiError(error)

      if (apiError.isValidation) {
        const { fieldErrors, formErrors } = mapValidationErrors(apiError.errors, fields)

        for (const [field, message] of Object.entries(fieldErrors)) {
          setError(field as Path<TValues>, { type: 'server', message: message as string })
        }

        // Nothing mapped onto a field, so the user would otherwise see no feedback.
        const leftovers = formErrors.length > 0 ? formErrors.join(' ') : null
        setFormError(
          Object.keys(fieldErrors).length === 0 ? (leftovers ?? apiError.message) : leftovers,
        )
        return apiError
      }

      setFormError(apiError.message)
      return apiError
    },
    [fields, setError],
  )

  return { formError, setFormError, clearFormError, applyError }
}
