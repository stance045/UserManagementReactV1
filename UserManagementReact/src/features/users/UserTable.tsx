import { ArrowDown, ArrowUp, ArrowUpDown, Pencil, Trash2 } from 'lucide-react'
import { Link } from 'react-router-dom'
import { Badge } from '@/components/ui/Badge'
import { Button } from '@/components/ui/Button'
import { buttonVariants } from '@/components/ui/button-variants'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/Table'
import { cn } from '@/lib/utils'
import { formatDateTime, initials } from '@/lib/formatters'
import { ROLES, type SortField, type SortOrder, type UserDto } from '@/types/api'

interface Column {
  field: SortField
  label: string
  className?: string
}

const COLUMNS: Column[] = [
  { field: 'firstName', label: 'Name' },
  { field: 'email', label: 'Email' },
  { field: 'isActive', label: 'Status', className: 'w-32' },
  { field: 'createdAt', label: 'Created', className: 'w-48' },
]

export interface UserTableProps {
  users: UserDto[]
  sortBy: SortField | undefined
  sortOrder: SortOrder
  onSort: (field: SortField) => void
  onToggleStatus: (user: UserDto) => void
  onDelete: (user: UserDto) => void
  /** The signed-in user, so we never offer to delete the account in use. */
  currentUserId: string | undefined
  isMutating?: boolean
}

export function UserTable({
  users,
  sortBy,
  sortOrder,
  onSort,
  onToggleStatus,
  onDelete,
  currentUserId,
  isMutating = false,
}: UserTableProps) {
  return (
    <Table>
      <TableHeader>
        <TableRow className="hover:bg-transparent">
          {COLUMNS.map((column) => {
            const isSorted = sortBy === column.field
            const SortIcon = !isSorted ? ArrowUpDown : sortOrder === 'asc' ? ArrowUp : ArrowDown

            return (
              <TableHead
                key={column.field}
                className={column.className}
                aria-sort={isSorted ? (sortOrder === 'asc' ? 'ascending' : 'descending') : 'none'}
              >
                <button
                  type="button"
                  onClick={() => onSort(column.field)}
                  className="inline-flex items-center gap-1 rounded uppercase tracking-wide transition-colors hover:text-foreground"
                >
                  {column.label}
                  <SortIcon
                    aria-hidden
                    className={cn('h-3.5 w-3.5', isSorted ? 'text-primary' : 'opacity-50')}
                  />
                </button>
              </TableHead>
            )
          })}
          <TableHead className="w-40">Roles</TableHead>
          <TableHead className="w-44 text-right">Actions</TableHead>
        </TableRow>
      </TableHeader>

      <TableBody>
        {users.map((user) => {
          const isSelf = user.id === currentUserId

          return (
            <TableRow key={user.id}>
              <TableCell>
                <div className="flex items-center gap-3">
                  <span
                    aria-hidden
                    className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary/10 text-xs font-semibold text-primary"
                  >
                    {initials(user.firstName, user.lastName)}
                  </span>
                  <span className="font-medium">{user.fullName}</span>
                </div>
              </TableCell>

              <TableCell className="text-muted-foreground">{user.email}</TableCell>

              <TableCell>
                <Badge variant={user.isActive ? 'success' : 'destructive'}>
                  {user.isActive ? 'Active' : 'Inactive'}
                </Badge>
              </TableCell>

              <TableCell className="text-muted-foreground">
                {formatDateTime(user.createdAt)}
              </TableCell>

              <TableCell>
                <div className="flex flex-wrap gap-1">
                  {user.roles.length === 0 ? (
                    <span className="text-sm text-muted-foreground">—</span>
                  ) : (
                    user.roles.map((role) => (
                      <Badge key={role} variant={role === ROLES.Admin ? 'primary' : 'outline'}>
                        {role}
                      </Badge>
                    ))
                  )}
                </div>
              </TableCell>

              <TableCell>
                <div className="flex items-center justify-end gap-1">
                  <Button
                    variant="ghost"
                    size="sm"
                    disabled={isMutating}
                    onClick={() => onToggleStatus(user)}
                  >
                    {user.isActive ? 'Deactivate' : 'Activate'}
                  </Button>

                  <Link
                    to={`/users/${user.id}`}
                    aria-label={`Edit ${user.fullName}`}
                    className={cn(buttonVariants({ variant: 'ghost', size: 'icon' }))}
                  >
                    <Pencil className="h-4 w-4" />
                  </Link>

                  <Button
                    variant="ghost"
                    size="icon"
                    aria-label={`Delete ${user.fullName}`}
                    // Deleting yourself would immediately invalidate the session.
                    title={isSelf ? 'You cannot delete your own account' : undefined}
                    disabled={isMutating || isSelf}
                    onClick={() => onDelete(user)}
                  >
                    <Trash2 className="h-4 w-4 text-destructive" />
                  </Button>
                </div>
              </TableCell>
            </TableRow>
          )
        })}
      </TableBody>
    </Table>
  )
}
