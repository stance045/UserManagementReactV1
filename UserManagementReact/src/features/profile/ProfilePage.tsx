import { useEffect } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { Badge } from '@/components/ui/Badge'
import { FormError } from '@/components/ui/FormError'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/Card'
import { ErrorState, PageSpinner } from '@/components/ui/States'
import { useApiFormErrors } from '@/hooks/useApiFormErrors'
import { toApiError } from '@/lib/apiError'
import { formatDateTime, initials } from '@/lib/formatters'
import { updateProfileSchema, type UpdateProfileFormValues } from '@/lib/validation'
import { ROLES } from '@/types/api'
import { useProfile, useUpdateProfile } from './useProfile'

const FIELDS = ['firstName', 'lastName'] as const

export default function ProfilePage() {
  const { data: profile, isPending, isError, error, refetch } = useProfile()
  const updateProfile = useUpdateProfile()

  const {
    register,
    handleSubmit,
    reset,
    setError,
    formState: { errors, isSubmitting, isDirty },
  } = useForm<UpdateProfileFormValues>({
    resolver: zodResolver(updateProfileSchema),
    defaultValues: { firstName: '', lastName: '' },
  })

  const { formError, clearFormError, applyError } = useApiFormErrors<UpdateProfileFormValues>(
    setError,
    FIELDS,
  )

  useEffect(() => {
    if (profile) reset({ firstName: profile.firstName, lastName: profile.lastName })
  }, [profile, reset])

  const onSubmit = handleSubmit(async (values) => {
    clearFormError()
    try {
      const updated = await updateProfile.mutateAsync(values)
      // Re-baseline the form so `isDirty` goes back to false after a save.
      reset({ firstName: updated.firstName, lastName: updated.lastName })
    } catch (submitError) {
      applyError(submitError)
    }
  })

  if (isPending) return <PageSpinner label="Loading profile" />

  if (isError) {
    return (
      <ErrorState
        title="Could not load your profile"
        description={toApiError(error).message}
        onRetry={() => void refetch()}
      />
    )
  }

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <header>
        <h1 className="text-2xl font-semibold tracking-tight">Your profile</h1>
        <p className="text-sm text-muted-foreground">
          Update your name. Email and roles are managed by an administrator.
        </p>
      </header>

      <Card>
        <CardHeader className="flex-row items-center gap-4 space-y-0">
          <span
            aria-hidden
            className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-primary/10 text-lg font-semibold text-primary"
          >
            {initials(profile.firstName, profile.lastName)}
          </span>
          <div className="min-w-0">
            <CardTitle className="truncate">{profile.fullName}</CardTitle>
            <CardDescription className="truncate">{profile.email}</CardDescription>
            <div className="mt-2 flex flex-wrap gap-1">
              <Badge variant={profile.isActive ? 'success' : 'destructive'}>
                {profile.isActive ? 'Active' : 'Inactive'}
              </Badge>
              {profile.roles.map((role) => (
                <Badge key={role} variant={role === ROLES.Admin ? 'primary' : 'outline'}>
                  {role}
                </Badge>
              ))}
            </div>
          </div>
        </CardHeader>

        <CardContent>
          <dl className="mb-6 grid gap-3 border-t border-border pt-4 text-sm sm:grid-cols-2">
            <div>
              <dt className="text-muted-foreground">Member since</dt>
              <dd className="font-medium">{formatDateTime(profile.createdAt)}</dd>
            </div>
            <div>
              <dt className="text-muted-foreground">Last updated</dt>
              <dd className="font-medium">{formatDateTime(profile.updatedAt)}</dd>
            </div>
          </dl>

          <form onSubmit={onSubmit} noValidate className="space-y-4">
            <FormError message={formError} />

            <div className="grid gap-4 sm:grid-cols-2">
              <Input
                {...register('firstName')}
                label="First name"
                autoComplete="given-name"
                error={errors.firstName?.message}
                disabled={isSubmitting}
                required
              />
              <Input
                {...register('lastName')}
                label="Last name"
                autoComplete="family-name"
                error={errors.lastName?.message}
                disabled={isSubmitting}
                required
              />
            </div>

            <Input label="Email" value={profile.email} readOnly disabled />

            <div className="flex justify-end">
              <Button type="submit" isLoading={isSubmitting} disabled={!isDirty}>
                Save changes
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  )
}
