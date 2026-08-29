import { useEffect } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { ArrowLeft } from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { FormError } from '@/components/ui/FormError'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/Card'
import { ErrorState, PageSpinner } from '@/components/ui/States'
import { useApiFormErrors } from '@/hooks/useApiFormErrors'
import { toApiError } from '@/lib/apiError'
import {
  PASSWORD_MIN_LENGTH,
  createUserSchema,
  updateUserSchema,
  type CreateUserFormValues,
  type UpdateUserFormValues,
} from '@/lib/validation'
import { ALL_ROLES, ROLES } from '@/types/api'
import { useCreateUser, useUpdateUser, useUser } from './useUsers'

const CREATE_FIELDS = ['firstName', 'lastName', 'email', 'password', 'roles'] as const
const EDIT_FIELDS = ['firstName', 'lastName', 'email'] as const

export default function UserFormPage() {
  const { id } = useParams<{ id: string }>()
  const isEdit = Boolean(id)

  return isEdit ? <EditUserForm id={id!} /> : <CreateUserForm />
}

/* ------------------------------------------------------------------ create -- */

function CreateUserForm() {
  const navigate = useNavigate()
  const createUser = useCreateUser()

  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<CreateUserFormValues>({
    resolver: zodResolver(createUserSchema),
    defaultValues: {
      firstName: '',
      lastName: '',
      email: '',
      password: '',
      roles: [ROLES.User],
    },
  })

  const { formError, clearFormError, applyError } = useApiFormErrors<CreateUserFormValues>(
    setError,
    CREATE_FIELDS,
  )

  const onSubmit = handleSubmit(async (values) => {
    clearFormError()
    try {
      await createUser.mutateAsync(values)
      navigate('/users')
    } catch (error) {
      applyError(error)
    }
  })

  return (
    <FormShell title="New user" description="Create an account and assign its roles.">
      <form onSubmit={onSubmit} noValidate className="space-y-4">
        <FormError message={formError} />

        <div className="grid gap-4 sm:grid-cols-2">
          <Input
            {...register('firstName')}
            label="First name"
            error={errors.firstName?.message}
            disabled={isSubmitting}
            required
          />
          <Input
            {...register('lastName')}
            label="Last name"
            error={errors.lastName?.message}
            disabled={isSubmitting}
            required
          />
        </div>

        <Input
          {...register('email')}
          type="email"
          label="Email"
          autoComplete="off"
          error={errors.email?.message}
          disabled={isSubmitting}
          required
        />

        <Input
          {...register('password')}
          type="password"
          label="Temporary password"
          autoComplete="new-password"
          hint={`At least ${PASSWORD_MIN_LENGTH} characters with upper, lower, a digit and a symbol.`}
          error={errors.password?.message}
          disabled={isSubmitting}
          required
        />

        <fieldset className="space-y-2">
          <legend className="text-sm font-medium">Roles</legend>
          <div className="flex flex-wrap gap-4">
            {ALL_ROLES.map((role) => (
              <label key={role} className="flex items-center gap-2 text-sm">
                <input
                  {...register('roles')}
                  type="checkbox"
                  value={role}
                  disabled={isSubmitting}
                  className="h-4 w-4 rounded border-input text-primary focus-visible:ring-2 focus-visible:ring-ring"
                />
                {role}
              </label>
            ))}
          </div>
          {errors.roles && (
            <p className="text-xs font-medium text-destructive">{errors.roles.message}</p>
          )}
        </fieldset>

        <FormActions isSubmitting={isSubmitting} submitLabel="Create user" />
      </form>
    </FormShell>
  )
}

/* -------------------------------------------------------------------- edit -- */

function EditUserForm({ id }: { id: string }) {
  const navigate = useNavigate()
  const { data: user, isPending, isError, error, refetch } = useUser(id)
  const updateUser = useUpdateUser()

  const {
    register,
    handleSubmit,
    reset,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<UpdateUserFormValues>({
    resolver: zodResolver(updateUserSchema),
    defaultValues: { firstName: '', lastName: '', email: '' },
  })

  const { formError, clearFormError, applyError } = useApiFormErrors<UpdateUserFormValues>(
    setError,
    EDIT_FIELDS,
  )

  // The form mounts before the fetch resolves, so seed it once the record lands.
  useEffect(() => {
    if (user) {
      reset({ firstName: user.firstName, lastName: user.lastName, email: user.email })
    }
  }, [user, reset])

  const onSubmit = handleSubmit(async (values) => {
    clearFormError()
    try {
      await updateUser.mutateAsync({ id, request: values })
      navigate('/users')
    } catch (submitError) {
      applyError(submitError)
    }
  })

  if (isPending) return <PageSpinner label="Loading user" />

  if (isError) {
    const apiError = toApiError(error)
    return (
      <ErrorState
        title={apiError.isNotFound ? 'User not found' : 'Could not load this user'}
        description={apiError.message}
        onRetry={apiError.isNotFound ? undefined : () => void refetch()}
      />
    )
  }

  return (
    <FormShell title={`Edit ${user.fullName}`} description="Email and name are editable here.">
      <form onSubmit={onSubmit} noValidate className="space-y-4">
        <FormError message={formError} />

        <div className="grid gap-4 sm:grid-cols-2">
          <Input
            {...register('firstName')}
            label="First name"
            error={errors.firstName?.message}
            disabled={isSubmitting}
            required
          />
          <Input
            {...register('lastName')}
            label="Last name"
            error={errors.lastName?.message}
            disabled={isSubmitting}
            required
          />
        </div>

        <Input
          {...register('email')}
          type="email"
          label="Email"
          error={errors.email?.message}
          disabled={isSubmitting}
          required
        />

        <p className="text-xs text-muted-foreground">
          Roles and status are managed from the user list; this form does not change them.
        </p>

        <FormActions isSubmitting={isSubmitting} submitLabel="Save changes" />
      </form>
    </FormShell>
  )
}

/* ------------------------------------------------------------------ shared -- */

function FormShell({
  title,
  description,
  children,
}: {
  title: string
  description: string
  children: React.ReactNode
}) {
  return (
    <div className="mx-auto max-w-2xl space-y-4">
      <Link
        to="/users"
        className="inline-flex items-center gap-1.5 rounded text-sm text-muted-foreground transition-colors hover:text-foreground"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to users
      </Link>

      <Card>
        <CardHeader>
          <CardTitle>{title}</CardTitle>
          <CardDescription>{description}</CardDescription>
        </CardHeader>
        <CardContent>{children}</CardContent>
      </Card>
    </div>
  )
}

function FormActions({
  isSubmitting,
  submitLabel,
}: {
  isSubmitting: boolean
  submitLabel: string
}) {
  return (
    <div className="flex justify-end gap-2 pt-2">
      <Link
        to="/users"
        className="inline-flex h-10 items-center rounded-md px-4 text-sm font-medium hover:bg-accent"
      >
        Cancel
      </Link>
      <Button type="submit" isLoading={isSubmitting}>
        {submitLabel}
      </Button>
    </div>
  )
}
