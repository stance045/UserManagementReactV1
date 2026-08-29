import { useCallback, useMemo } from 'react'
import { useSearchParams } from 'react-router-dom'
import {
  SORTABLE_FIELDS,
  type SortField,
  type SortOrder,
  type UserQueryParameters,
} from '@/types/api'

export const DEFAULT_PAGE_SIZE = 10
const DEFAULT_SORT_BY: SortField = 'createdAt'
const DEFAULT_SORT_ORDER: SortOrder = 'desc'

/** Only these keys are read back out of the URL; anything else a user types is ignored. */
type Patch = Partial<{
  search: string
  role: string
  isActive: boolean | undefined
  pageNumber: number
  pageSize: number
  sortBy: SortField
  sortOrder: SortOrder
}>

function parseSortBy(value: string | null): SortField {
  const match = SORTABLE_FIELDS.find((field) => field.toLowerCase() === value?.toLowerCase())
  return match ?? DEFAULT_SORT_BY
}

function parsePositiveInt(value: string | null, fallback: number): number {
  const parsed = Number(value)
  return Number.isInteger(parsed) && parsed > 0 ? parsed : fallback
}

/**
 * The user list's filters live in the query string, which makes any view shareable and
 * survives a refresh. Nothing here is mirrored into component state.
 */
export function useUserQueryParams() {
  const [searchParams, setSearchParams] = useSearchParams()

  const params: UserQueryParameters = useMemo(() => {
    const isActiveRaw = searchParams.get('isActive')

    return {
      search: searchParams.get('search') || undefined,
      role: searchParams.get('role') || undefined,
      isActive: isActiveRaw === null || isActiveRaw === '' ? undefined : isActiveRaw === 'true',
      pageNumber: parsePositiveInt(searchParams.get('page'), 1),
      // The API clamps above 100; clamp here too so the control never shows a lie.
      pageSize: Math.min(parsePositiveInt(searchParams.get('pageSize'), DEFAULT_PAGE_SIZE), 100),
      sortBy: parseSortBy(searchParams.get('sortBy')),
      sortOrder: searchParams.get('sortOrder') === 'asc' ? 'asc' : DEFAULT_SORT_ORDER,
    }
  }, [searchParams])

  const setParams = useCallback(
    (patch: Patch) => {
      setSearchParams(
        (current) => {
          const next = new URLSearchParams(current)

          const write = (key: string, value: string | undefined) => {
            if (value === undefined || value === '') next.delete(key)
            else next.set(key, value)
          }

          if ('search' in patch) write('search', patch.search?.trim() || undefined)
          if ('role' in patch) write('role', patch.role || undefined)
          if ('isActive' in patch)
            write('isActive', patch.isActive === undefined ? undefined : String(patch.isActive))
          if ('pageSize' in patch)
            write('pageSize', patch.pageSize ? String(patch.pageSize) : undefined)
          if ('sortBy' in patch) write('sortBy', patch.sortBy)
          if ('sortOrder' in patch) write('sortOrder', patch.sortOrder)

          // Any change to what is being filtered invalidates the current page number,
          // so reset to page 1 unless the caller is explicitly paging.
          if ('pageNumber' in patch) {
            write(
              'page',
              patch.pageNumber && patch.pageNumber > 1 ? String(patch.pageNumber) : undefined,
            )
          } else {
            next.delete('page')
          }

          return next
        },
        { replace: true },
      )
    },
    [setSearchParams],
  )

  /** Clicking the same column flips direction; a new column starts ascending. */
  const toggleSort = useCallback(
    (field: SortField) => {
      const nextOrder: SortOrder =
        params.sortBy === field && params.sortOrder === 'asc' ? 'desc' : 'asc'
      setParams({ sortBy: field, sortOrder: nextOrder })
    },
    [params.sortBy, params.sortOrder, setParams],
  )

  const resetFilters = useCallback(() => {
    setParams({ search: undefined, role: undefined, isActive: undefined })
  }, [setParams])

  const hasActiveFilters = Boolean(params.search || params.role || params.isActive !== undefined)

  return { params, setParams, toggleSort, resetFilters, hasActiveFilters }
}
