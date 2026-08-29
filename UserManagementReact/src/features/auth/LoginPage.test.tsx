import { HttpResponse, http } from 'msw'
import { describe, expect, it } from 'vitest'
import { screen, waitFor } from '@testing-library/react'
import { renderWithProviders } from '@/test/utils'
import { server } from '@/test/server'
import { tokenStorage } from '@/lib/tokenStorage'
import LoginPage from './LoginPage'

describe('LoginPage', () => {
  it('blocks submission and shows client-side messages when fields are empty', async () => {
    const { user } = renderWithProviders(<LoginPage />)

    await user.click(screen.getByRole('button', { name: /sign in/i }))

    expect(await screen.findByText('Email is required.')).toBeInTheDocument()
    expect(screen.getByText('Password is required.')).toBeInTheDocument()
    expect(tokenStorage.getAccessToken()).toBeNull()
  })

  it('stores the token pair on a successful sign-in', async () => {
    const { user } = renderWithProviders(<LoginPage />)

    await user.type(screen.getByLabelText(/email/i), 'grace@example.com')
    await user.type(screen.getByLabelText(/^password/i), 'Password1!')
    await user.click(screen.getByRole('button', { name: /sign in/i }))

    await waitFor(() => expect(tokenStorage.getAccessToken()).toBe('test-access-token'))
    expect(tokenStorage.getRefreshToken()).toBe('test-refresh-token')
  })

  it('surfaces the API detail message when credentials are rejected', async () => {
    server.use(
      http.post('/api/v1/auth/login', () =>
        HttpResponse.json(
          { status: 401, title: 'Unauthorized.', detail: 'Invalid email or password.' },
          { status: 401 },
        ),
      ),
    )

    const { user } = renderWithProviders(<LoginPage />)

    await user.type(screen.getByLabelText(/email/i), 'grace@example.com')
    await user.type(screen.getByLabelText(/^password/i), 'nope')
    await user.click(screen.getByRole('button', { name: /sign in/i }))

    expect(await screen.findByRole('alert')).toHaveTextContent('Invalid email or password.')
    expect(tokenStorage.getAccessToken()).toBeNull()
  })

  it('maps ProblemDetails validation errors onto their fields', async () => {
    server.use(
      http.post('/api/v1/auth/login', () =>
        HttpResponse.json(
          {
            status: 400,
            title: 'One or more validation errors occurred.',
            errors: { Email: ['Email must be a valid email address.'] },
          },
          { status: 400 },
        ),
      ),
    )

    const { user } = renderWithProviders(<LoginPage />)

    await user.type(screen.getByLabelText(/email/i), 'not-an-email')
    await user.type(screen.getByLabelText(/^password/i), 'Password1!')
    await user.click(screen.getByRole('button', { name: /sign in/i }))

    expect(await screen.findByText('Email must be a valid email address.')).toBeInTheDocument()
  })

  it('disables the submit button while the request is in flight', async () => {
    server.use(
      http.post('/api/v1/auth/login', async () => {
        await new Promise((resolve) => setTimeout(resolve, 100))
        return HttpResponse.json({ status: 401, title: 'Unauthorized.' }, { status: 401 })
      }),
    )

    const { user } = renderWithProviders(<LoginPage />)

    await user.type(screen.getByLabelText(/email/i), 'grace@example.com')
    await user.type(screen.getByLabelText(/^password/i), 'Password1!')
    await user.click(screen.getByRole('button', { name: /sign in/i }))

    // A second click here is exactly the double-submit we are guarding against.
    await waitFor(() => expect(screen.getByRole('button', { name: /signing in/i })).toBeDisabled())
  })

  it('toggles password visibility', async () => {
    const { user } = renderWithProviders(<LoginPage />)

    const password = screen.getByLabelText(/^password/i)
    expect(password).toHaveAttribute('type', 'password')

    await user.click(screen.getByRole('button', { name: /show password/i }))
    expect(password).toHaveAttribute('type', 'text')
  })
})
