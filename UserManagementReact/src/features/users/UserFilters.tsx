import { useEffect, useState } from 'react'
import { Search, X } from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { Select } from '@/components/ui/Select'
import { useDebounce } from '@/hooks/useDebounce'
import { ALL_ROLES, type UserQueryParameters } from '@/types/api'

export interface UserFiltersProps {
  params: UserQueryParameters
  onChange: (patch: { search?: string; role?: string; isActive?: boolean | undefined }) => void
  onReset: () => void
  hasActiveFilters: boolean
}

export function UserFilters({ params, onChange, onReset, hasActiveFilters }: UserFiltersProps) {
  // The input is the one place we mirror URL state locally: typing must stay
  // responsive, and only the settled value is pushed back to the query string.
  const [searchInput, setSearchInput] = useState(params.search ?? '')
  const debouncedSearch = useDebounce(searchInput)

  useEffect(() => {
    const current = params.search ?? ''
    if (debouncedSearch.trim() !== current) onChange({ search: debouncedSearch })
    // `onChange` is stable; re-running on `params.search` would fight the user's typing.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [debouncedSearch])

  // Keep the box in step when the URL changes from elsewhere (back button, reset).
  useEffect(() => {
    setSearchInput((current) =>
      current.trim() === (params.search ?? '') ? current : (params.search ?? ''),
    )
  }, [params.search])

  const statusValue = params.isActive === undefined ? '' : String(params.isActive)

  return (
    <div className="flex flex-col gap-3 border-b border-border p-4 lg:flex-row lg:items-end">
      <div className="relative flex-1">
        <Search
          aria-hidden
          className="pointer-events-none absolute left-3 top-[2.15rem] h-4 w-4 text-muted-foreground"
        />
        <Input
          label="Search"
          type="search"
          value={searchInput}
          onChange={(event) => setSearchInput(event.target.value)}
          placeholder="Name or email…"
          className="pl-9"
        />
      </div>

      <Select
        label="Role"
        className="lg:w-44"
        value={params.role ?? ''}
        onChange={(event) => onChange({ role: event.target.value })}
      >
        <option value="">All roles</option>
        {ALL_ROLES.map((role) => (
          <option key={role} value={role}>
            {role}
          </option>
        ))}
      </Select>

      <Select
        label="Status"
        className="lg:w-44"
        value={statusValue}
        onChange={(event) =>
          onChange({
            isActive: event.target.value === '' ? undefined : event.target.value === 'true',
          })
        }
      >
        <option value="">All statuses</option>
        <option value="true">Active</option>
        <option value="false">Inactive</option>
      </Select>

      {hasActiveFilters && (
        <Button variant="ghost" onClick={onReset} className="lg:mb-0">
          <X className="h-4 w-4" />
          Clear
        </Button>
      )}
    </div>
  )
}
