import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { queryKeys } from '@/lib/queryClient'
import { useToast } from '@/hooks/useToast'
import { useAuth } from '@/features/auth/useAuth'
import { usersApi } from '@/features/users/usersApi'
import type { UpdateProfileRequest } from '@/types/api'

export function useProfile() {
  return useQuery({
    queryKey: queryKeys.profile.me,
    queryFn: ({ signal }) => usersApi.getProfile(signal),
  })
}

export function useUpdateProfile() {
  const queryClient = useQueryClient()
  const toast = useToast()
  const { setUser } = useAuth()

  return useMutation({
    mutationFn: (request: UpdateProfileRequest) => usersApi.updateProfile(request),
    onSuccess: (user) => {
      queryClient.setQueryData(queryKeys.profile.me, user)
      // The header greets the user by name, so it has to hear about the rename too.
      setUser(user)
      void queryClient.invalidateQueries({ queryKey: queryKeys.users.lists() })
      toast.success('Profile updated')
    },
  })
}
