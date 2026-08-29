import { Link, useNavigate } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { UserPlus } from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { FormError } from '@/components/ui/FormError'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/Card'
import { useApiFormErrors } from '@/hooks/useApiFormErrors'
import { useToast } from '@/hooks/useToast'
import { PASSWORD_MIN_LENGTH, registerSchema, type RegisterFormValues } from '@/lib/validation'
import { ROLES } from '@/types/api'
import { useAuth } from './useAuth'

const FIELDS = ['firstName', 'lastName', 'email', 'password', 'confirmPassword'] as const

export default function RegisterPage() {
  const { register: registerUser } = useAuth()
  const navigate = useNavigate()
  const toast = useToast()

  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<RegisterFormValues>({
    resolver: zodResolver(registerSchema),
    defaultValues: { firstName: '', lastName: '', email: '', password: '', confirmPassword: '' },
  })

  const { formError, clearFormError, applyError } = useApiFormErrors<RegisterFormValues>(
    setError,
    FIELDS,
  )

  const onSubmit = handleSubmit(async (values) => {
    clearFormError()
    try {
      const user = await registerUser(values)
      toast.success('Account created', `Welcome, ${user.firstName}.`)
      const isAdmin = user.roles.some((role) => role.toLowerCase() === ROLES.Admin.toLowerCase())
      navigate(isAdmin ? '/users' : '/profile', { replace: true })
    } catch (error) {
      applyError(error)
    }
  })

  return (
    <div className="flex min-h-screen items-center justify-center bg-muted/30 p-4">
      <Card className="w-full max-w-md">
        <CardHeader className="items-center text-center">
          <div className="mb-2 flex h-12 w-12 items-center justify-center rounded-full bg-primary/10">
            <UserPlus aria-hidden className="h-6 w-6 text-primary" />
          </div>
          <CardTitle>Create an account</CardTitle>
          <CardDescription>New accounts start with the User role</CardDescription>
        </CardHeader>

        <CardContent>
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

            <Input
              {...register('email')}
              type="email"
              label="Email"
              autoComplete="email"
              placeholder="you@example.com"
              error={errors.email?.message}
              disabled={isSubmitting}
              required
            />

            <Input
              {...register('password')}
              type="password"
              label="Password"
              autoComplete="new-password"
              hint={`At least ${PASSWORD_MIN_LENGTH} characters with upper, lower, a digit and a symbol.`}
              error={errors.password?.message}
              disabled={isSubmitting}
              required
            />

            <Input
              {...register('confirmPassword')}
              type="password"
              label="Confirm password"
              autoComplete="new-password"
              error={errors.confirmPassword?.message}
              disabled={isSubmitting}
              required
            />

            <Button type="submit" className="w-full" isLoading={isSubmitting}>
              {isSubmitting ? 'Creating account…' : 'Create account'}
            </Button>
          </form>

          <p className="mt-6 text-center text-sm text-muted-foreground">
            Already registered?{' '}
            <Link to="/login" className="font-medium text-primary hover:underline">
              Sign in
            </Link>
          </p>
        </CardContent>
      </Card>
    </div>
  )
}
