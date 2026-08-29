import { describe, expect, it } from 'vitest'
import { act, renderHook } from '@testing-library/react'
import { MemoryRouter, useLocation } from 'react-router-dom'
import type { ReactNode } from 'react'
import { useUserQueryParams } from './useUserQueryParams'

function wrapperFor(initial: string) {
  return function Wrapper({ children }: { children: ReactNode }) {
    return <MemoryRouter initialEntries={[initial]}>{children}</MemoryRouter>
  }
}

function renderParams(initial = '/users') {
  return renderHook(() => ({ ...useUserQueryParams(), location: useLocation() }), {
    wrapper: wrapperFor(initial),
  })
}

describe('useUserQueryParams', () => {
  it('applies defaults when the URL is bare', () => {
    const { result } = renderParams()

    expect(result.current.params).toMatchObject({
      pageNumber: 1,
      pageSize: 10,
      sortBy: 'createdAt',
      sortOrder: 'desc',
    })
    expect(result.current.hasActiveFilters).toBe(false)
  })

  it('reads every supported parameter out of the query string', () => {
    const { result } = renderParams(
      '/users?search=ada&role=Admin&isActive=false&page=3&pageSize=25&sortBy=email&sortOrder=asc',
    )

    expect(result.current.params).toEqual({
      search: 'ada',
      role: 'Admin',
      isActive: false,
      pageNumber: 3,
      pageSize: 25,
      sortBy: 'email',
      sortOrder: 'asc',
    })
    expect(result.current.hasActiveFilters).toBe(true)
  })

  it('falls back to defaults for values the API would reject', () => {
    const { result } = renderParams('/users?page=-4&pageSize=9999&sortBy=passwordHash')

    expect(result.current.params.pageNumber).toBe(1)
    expect(result.current.params.pageSize).toBe(100)
    expect(result.current.params.sortBy).toBe('createdAt')
  })

  it('writes changes back into the URL', () => {
    const { result } = renderParams()

    act(() => result.current.setParams({ search: 'grace', role: 'Admin' }))

    expect(result.current.location.search).toContain('search=grace')
    expect(result.current.location.search).toContain('role=Admin')
  })

  it('drops the page when a filter changes', () => {
    const { result } = renderParams('/users?page=5')

    act(() => result.current.setParams({ search: 'ada' }))

    expect(result.current.params.pageNumber).toBe(1)
    expect(result.current.location.search).not.toContain('page=')
  })

  it('keeps the page when paging explicitly', () => {
    const { result } = renderParams('/users?search=ada')

    act(() => result.current.setParams({ pageNumber: 4 }))

    expect(result.current.params.pageNumber).toBe(4)
    expect(result.current.params.search).toBe('ada')
  })

  it('flips direction on the same column and restarts ascending on a new one', () => {
    const { result } = renderParams('/users?sortBy=email&sortOrder=asc')

    act(() => result.current.toggleSort('email'))
    expect(result.current.params.sortOrder).toBe('desc')

    act(() => result.current.toggleSort('firstName'))
    expect(result.current.params).toMatchObject({ sortBy: 'firstName', sortOrder: 'asc' })
  })

  it('clears filters but leaves sorting alone', () => {
    const { result } = renderParams('/users?search=ada&role=Admin&isActive=true&sortBy=email')

    act(() => result.current.resetFilters())

    expect(result.current.params.search).toBeUndefined()
    expect(result.current.params.role).toBeUndefined()
    expect(result.current.params.isActive).toBeUndefined()
    expect(result.current.params.sortBy).toBe('email')
  })
})
