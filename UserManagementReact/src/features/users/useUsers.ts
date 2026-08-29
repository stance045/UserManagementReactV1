import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { queryKeys } from '@/lib/queryClient'
import { toApiError } from '@/lib/apiError'
import { useToast } from '@/hooks/useToast'
import type {
  CreateUserRequest,
  UpdateUserRequest,
  UserDto,
  UserQueryParameters,
} from '@/types/api'
import { usersApi } from './usersApi'

/**
 * Paged user list. `keepPreviousData` keeps the current rows on screen while the next
 * page loads, so paging does not flash an empty table.
 */
export function useUsers(params: UserQueryParameters) {
  return useQuery({
    queryKey: queryKeys.users.list(params as unknown as Record<string, unknown>),
    queryFn: ({ signal }) => usersApi.list(params, signal),
    placeholderData: keepPreviousData,
  })
}

export function useUser(id: string | undefined) {
  return useQuery({
    queryKey: queryKeys.users.detail(id ?? ''),
    queryFn: ({ signal }) => usersApi.getById(id!, signal),
    enabled: Boolean(id),
  })
}

export function useCreateUser() {
  const queryClient = useQueryClient()
  const toast = useToast()

  return useMutation({
    mutationFn: (request: CreateUserRequest) => usersApi.create(request),
    onSuccess: (user) => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.users.lists() })
      toast.success('User created', user.fullName)
    },
  })
}

export function useUpdateUser() {
  const queryClient = useQueryClient()
  const toast = useToast()

  return useMutation({
    mutationFn: ({ id, request }: { id: string; request: UpdateUserRequest }) =>
      usersApi.update(id, request),
    onSuccess: (user) => {
      queryClient.setQueryData(queryKeys.users.detail(user.id), user)
      void queryClient.invalidateQueries({ queryKey: queryKeys.users.lists() })
      toast.success('User updated', user.fullName)
    },
  })
}

/**
 * Status toggle, applied optimistically: the switch is a single boolean, so a rollback
 * is cheap and the flip feels instant.
 */
export function useUpdateUserStatus() {
  const queryClient = useQueryClient()
  const toast = useToast()

  return useMutation({
    mutationFn: ({ id, isActive }: { id: string; isActive: boolean }) =>
      usersApi.updateStatus(id, { isActive }),

    onMutate: async ({ id, isActive }) => {
      await queryClient.cancelQueries({ queryKey: queryKeys.users.all })
      const snapshot = queryClient.getQueriesData({ queryKey: queryKeys.users.all })

      queryClient.setQueriesData<{ items: UserDto[] } | UserDto>(
        { queryKey: queryKeys.users.all },
        (current) => {
          if (!current) return current
          if ('items' in current) {
            return {
              ...current,
              items: current.items.map((user) => (user.id === id ? { ...user, isActive } : user)),
            }
          }
          return current.id === id ? { ...current, isActive } : current
        },
      )

      return { snapshot }
    },

    onError: (error, _variables, context) => {
      context?.snapshot.forEach(([key, data]) => queryClient.setQueryData(key, data))
      toast.error('Could not change status', toApiError(error).message)
    },

    onSuccess: (user) => {
      toast.success(user.isActive ? 'User activated' : 'User deactivated', user.fullName)
    },

    onSettled: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.users.all })
    },
  })
}

export function useDeleteUser() {
  const queryClient = useQueryClient()
  const toast = useToast()

  return useMutation({
    mutationFn: (id: string) => usersApi.remove(id),
    onSuccess: (_data, id) => {
      queryClient.removeQueries({ queryKey: queryKeys.users.detail(id) })
      void queryClient.invalidateQueries({ queryKey: queryKeys.users.lists() })
      toast.success('User deleted')
    },
    onError: (error) => {
      toast.error('Could not delete user', toApiError(error).message)
    },
  })
}
