import { expect, test } from '@playwright/test'
import { installApiMocks, ADMIN_EMAIL, PASSWORD } from './fixtures/api-mock'

/**
 * These specs run against the built bundle with the API stubbed at the network layer
 * (see `fixtures/api-mock.ts`). Point `E2E_BASE_URL` at a deployment and delete the
 * `installApiMocks` call to run the same flows against a real API.
 */
test.describe('authentication', () => {
  test.beforeEach(async ({ page }) => {
    await installApiMocks(page)
  })

  test('rejects an empty form before touching the network', async ({ page }) => {
    await page.goto('/login')
    await page.getByRole('button', { name: 'Sign in' }).click()

    await expect(page.getByText('Email is required.')).toBeVisible()
    await expect(page.getByText('Password is required.')).toBeVisible()
    await expect(page).toHaveURL(/\/login$/)
  })

  test('shows the API message when credentials are wrong', async ({ page }) => {
    await page.goto('/login')

    await page.getByLabel('Email').fill(ADMIN_EMAIL)
    await page.locator('input[name="password"]').fill('WrongPassword1!')
    await page.getByRole('button', { name: 'Sign in' }).click()

    await expect(page.getByRole('alert')).toContainText('Invalid email or password.')
    await expect(page).toHaveURL(/\/login$/)
  })

  test('signs an admin in and lands on the user list', async ({ page }) => {
    await page.goto('/login')

    await page.getByLabel('Email').fill(ADMIN_EMAIL)
    await page.locator('input[name="password"]').fill(PASSWORD)
    await page.getByRole('button', { name: 'Sign in' }).click()

    await expect(page).toHaveURL(/\/users$/)
    await expect(page.getByRole('heading', { name: 'Users', level: 1 })).toBeVisible()
  })

  test('sends an anonymous visitor from a deep link to login and back again', async ({ page }) => {
    await page.goto('/users?search=ada')
    await expect(page).toHaveURL(/\/login$/)

    await page.getByLabel('Email').fill(ADMIN_EMAIL)
    await page.locator('input[name="password"]').fill(PASSWORD)
    await page.getByRole('button', { name: 'Sign in' }).click()

    // The guard remembered the original destination, filters included.
    await expect(page).toHaveURL(/\/users\?search=ada$/)
  })

  test('signs out and blocks the protected route again', async ({ page }) => {
    await page.goto('/login')
    await page.getByLabel('Email').fill(ADMIN_EMAIL)
    await page.locator('input[name="password"]').fill(PASSWORD)
    await page.getByRole('button', { name: 'Sign in' }).click()
    await expect(page).toHaveURL(/\/users$/)

    await page.getByRole('button', { name: 'Sign out' }).click()
    await expect(page).toHaveURL(/\/login$/)

    await page.goto('/users')
    await expect(page).toHaveURL(/\/login$/)
  })
})
