import { useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { Eye, EyeOff, Users } from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { FormError } from '@/components/ui/FormError'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/Card'
import { useApiFormErrors } from '@/hooks/useApiFormErrors'
import { loginSchema, type LoginFormValues } from '@/lib/validation'
import { ROLES } from '@/types/api'
import { useAuth } from './useAuth'

const FIELDS = ['email', 'password'] as const

export default function LoginPage() {
  const { login } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const [showPassword, setShowPassword] = useState(false)

  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: '', password: '' },
  })

  const { formError, clearFormError, applyError } = useApiFormErrors<LoginFormValues>(
    setError,
    FIELDS,
  )

  // Where the user was headed before ProtectedRoute intercepted them.
  const redirectTo = (location.state as { from?: string } | null)?.from

  const onSubmit = handleSubmit(async (values) => {
    clearFormError()
    try {
      const user = await login(values)
      const isAdmin = user.roles.some((role) => role.toLowerCase() === ROLES.Admin.toLowerCase())
      navigate(redirectTo ?? (isAdmin ? '/users' : '/profile'), { replace: true })
    } catch (error) {
      applyError(error)
    }
  })

  return (
    <div className="flex min-h-screen items-center justify-center bg-muted/30 p-4">
      <Card className="w-full max-w-md">
        <CardHeader className="items-center text-center">
          <div className="mb-2 flex h-12 w-12 items-center justify-center rounded-full bg-primary/10">
            <Users aria-hidden className="h-6 w-6 text-primary" />
          </div>
          <CardTitle>Sign in</CardTitle>
          <CardDescription>Access the user management console</CardDescription>
        </CardHeader>

        <CardContent>
          <form onSubmit={onSubmit} noValidate className="space-y-4">
            <FormError message={formError} />

            <Input
              {...register('email')}
              type="email"
              label="Email"
              autoComplete="username"
              placeholder="you@example.com"
              error={errors.email?.message}
              disabled={isSubmitting}
              required
            />

            <div className="relative">
              <Input
                {...register('password')}
                type={showPassword ? 'text' : 'password'}
                label="Password"
                autoComplete="current-password"
                placeholder="••••••••"
                error={errors.password?.message}
                disabled={isSubmitting}
                className="pr-10"
                required
              />
              <button
                type="button"
                onClick={() => setShowPassword((current) => !current)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                className="absolute right-2 top-[1.9rem] rounded p-1 text-muted-foreground hover:text-foreground"
              >
                {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>

            <Button type="submit" className="w-full" isLoading={isSubmitting}>
              {isSubmitting ? 'Signing in…' : 'Sign in'}
            </Button>
          </form>

          <p className="mt-6 text-center text-sm text-muted-foreground">
            No account?{' '}
            <Link to="/register" className="font-medium text-primary hover:underline">
              Create one
            </Link>
          </p>
        </CardContent>
      </Card>
    </div>
  )
}
