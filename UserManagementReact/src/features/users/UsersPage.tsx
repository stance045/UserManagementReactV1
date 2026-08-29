import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Plus, Users as UsersIcon } from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { buttonVariants } from '@/components/ui/button-variants'
import { Card } from '@/components/ui/Card'
import { Modal } from '@/components/ui/Modal'
import { Pagination } from '@/components/ui/Pagination'
import { EmptyState, ErrorState, TableSkeleton } from '@/components/ui/States'
import { toApiError } from '@/lib/apiError'
import { cn } from '@/lib/utils'
import { useUserQueryParams } from '@/hooks/useUserQueryParams'
import { useAuth } from '@/features/auth/useAuth'
import type { UserDto } from '@/types/api'
import { UserFilters } from './UserFilters'
import { UserTable } from './UserTable'
import { useDeleteUser, useUpdateUserStatus, useUsers } from './useUsers'

export default function UsersPage() {
  const { user: currentUser } = useAuth()
  const { params, setParams, toggleSort, resetFilters, hasActiveFilters } = useUserQueryParams()
  const { data, isPending, isError, error, isFetching, refetch } = useUsers(params)

  const updateStatus = useUpdateUserStatus()
  const deleteUser = useDeleteUser()
  const [pendingDelete, setPendingDelete] = useState<UserDto | null>(null)

  const isMutating = updateStatus.isPending || deleteUser.isPending

  const confirmDelete = async () => {
    if (!pendingDelete) return
    try {
      await deleteUser.mutateAsync(pendingDelete.id)
    } finally {
      // Close either way; the failure is already surfaced as a toast.
      setPendingDelete(null)
    }
  }

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Users</h1>
          <p className="text-sm text-muted-foreground">
            Create, edit and deactivate accounts across the organisation.
          </p>
        </div>

        <Link to="/users/new" className={cn(buttonVariants({ variant: 'primary' }))}>
          <Plus className="h-4 w-4" />
          New user
        </Link>
      </header>

      <Card className="overflow-hidden">
        <UserFilters
          params={params}
          onChange={setParams}
          onReset={resetFilters}
          hasActiveFilters={hasActiveFilters}
        />

        {isPending ? (
          <TableSkeleton />
        ) : isError ? (
          <ErrorState description={toApiError(error).message} onRetry={() => void refetch()} />
        ) : data.items.length === 0 ? (
          <EmptyState
            icon={UsersIcon}
            title={hasActiveFilters ? 'No users match those filters' : 'No users yet'}
            description={
              hasActiveFilters
                ? 'Try a broader search or clear the filters.'
                : 'Create the first account to get started.'
            }
            action={
              hasActiveFilters ? (
                <Button variant="outline" onClick={resetFilters}>
                  Clear filters
                </Button>
              ) : (
                <Link to="/users/new" className={cn(buttonVariants({ variant: 'primary' }))}>
                  <Plus className="h-4 w-4" />
                  New user
                </Link>
              )
            }
          />
        ) : (
          <>
            {/* Refetches keep the old rows visible; dim them so the staleness shows. */}
            <div className={cn('transition-opacity', isFetching && 'opacity-60')}>
              <UserTable
                users={data.items}
                sortBy={params.sortBy}
                sortOrder={params.sortOrder ?? 'desc'}
                onSort={toggleSort}
                onToggleStatus={(user) =>
                  updateStatus.mutate({ id: user.id, isActive: !user.isActive })
                }
                onDelete={setPendingDelete}
                currentUserId={currentUser?.id}
                isMutating={isMutating}
              />
            </div>

            <Pagination
              pageNumber={data.pageNumber}
              pageSize={data.pageSize}
              totalCount={data.totalCount}
              totalPages={data.totalPages}
              hasPreviousPage={data.hasPreviousPage}
              hasNextPage={data.hasNextPage}
              onPageChange={(page) => setParams({ pageNumber: page })}
              onPageSizeChange={(size) => setParams({ pageSize: size })}
              disabled={isFetching}
            />
          </>
        )}
      </Card>

      <Modal
        open={pendingDelete !== null}
        onClose={() => setPendingDelete(null)}
        title="Delete user"
        description={
          pendingDelete
            ? `${pendingDelete.fullName} (${pendingDelete.email}) will be permanently removed. This cannot be undone.`
            : undefined
        }
        footer={
          <>
            <Button
              variant="outline"
              onClick={() => setPendingDelete(null)}
              disabled={deleteUser.isPending}
            >
              Cancel
            </Button>
            <Button
              variant="destructive"
              onClick={() => void confirmDelete()}
              isLoading={deleteUser.isPending}
            >
              Delete user
            </Button>
          </>
        }
      />
    </div>
  )
}
