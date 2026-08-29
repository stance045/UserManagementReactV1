import { expect, test, type Page } from '@playwright/test'
import { installApiMocks, ADMIN_EMAIL, PASSWORD } from './fixtures/api-mock'

async function signIn(page: Page) {
  await page.goto('/login')
  await page.getByLabel('Email').fill(ADMIN_EMAIL)
  await page.locator('input[name="password"]').fill(PASSWORD)
  await page.getByRole('button', { name: 'Sign in' }).click()
  await expect(page).toHaveURL(/\/users$/)
}

test.describe('user management', () => {
  test.beforeEach(async ({ page }) => {
    await installApiMocks(page)
    await signIn(page)
  })

  test('creates a user and shows it in the list', async ({ page }) => {
    await page.getByRole('link', { name: 'New user' }).first().click()
    await expect(page).toHaveURL(/\/users\/new$/)

    await page.getByLabel('First name').fill('Alan')
    await page.getByLabel('Last name').fill('Turing')
    await page.getByLabel('Email').fill('alan@example.com')
    await page.getByLabel('Temporary password').fill('Password1!')
    await page.getByRole('button', { name: 'Create user' }).click()

    await expect(page).toHaveURL(/\/users$/)
    await page.getByLabel('Search').fill('Alan')
    await expect(page.getByRole('cell', { name: 'Alan Turing', exact: true })).toBeVisible()
  })

  test('surfaces a duplicate-email conflict on the form', async ({ page }) => {
    await page.goto('/users/new')

    await page.getByLabel('First name').fill('Grace')
    await page.getByLabel('Last name').fill('Hopper')
    await page.getByLabel('Email').fill(ADMIN_EMAIL)
    await page.getByLabel('Temporary password').fill('Password1!')
    await page.getByRole('button', { name: 'Create user' }).click()

    await expect(page.getByRole('alert')).toContainText('already in use')
    await expect(page).toHaveURL(/\/users\/new$/)
  })

  test('edits a user', async ({ page }) => {
    await page.getByRole('link', { name: 'Edit User1 Test' }).click()

    const firstName = page.getByLabel('First name')
    await expect(firstName).toHaveValue('User1')

    await firstName.fill('Renamed')
    await page.getByRole('button', { name: 'Save changes' }).click()

    await expect(page).toHaveURL(/\/users$/)
    await expect(page.getByRole('cell', { name: 'Renamed Test', exact: true })).toBeVisible()
  })

  test('toggles a user status', async ({ page }) => {
    const row = page.getByRole('row').filter({ hasText: 'User2 Test' })
    await expect(row.getByText('Active')).toBeVisible()

    await row.getByRole('button', { name: 'Deactivate' }).click()

    await expect(
      page.getByRole('row').filter({ hasText: 'User2 Test' }).getByText('Inactive'),
    ).toBeVisible()
  })

  test('deletes a user after confirmation', async ({ page }) => {
    await page.getByRole('button', { name: 'Delete User3 Test' }).click()

    const dialog = page.getByRole('dialog')
    await expect(dialog).toContainText('permanently removed')
    await dialog.getByRole('button', { name: 'Delete user' }).click()

    await expect(page.getByRole('cell', { name: 'User3 Test', exact: true })).toHaveCount(0)
  })

  test('keeps search, filter and page in the URL so the view is shareable', async ({ page }) => {
    await page.getByLabel('Search').fill('User1')
    await expect(page).toHaveURL(/search=User1/)

    await page.getByLabel('Status').selectOption('true')
    await expect(page).toHaveURL(/isActive=true/)

    // A fresh load of the same URL must reproduce the same view.
    await page.reload()
    await expect(page.getByLabel('Search')).toHaveValue('User1')
    await expect(page.getByLabel('Status')).toHaveValue('true')
  })

  test('pages through results server-side', async ({ page }) => {
    await expect(page.getByText(/showing 1–10 of 15 users/i)).toBeVisible()

    await page.getByRole('button', { name: 'Page 2' }).click()

    await expect(page.getByText(/showing 11–15 of 15 users/i)).toBeVisible()
    await expect(page).toHaveURL(/page=2/)
  })

  test('lets the admin edit their own profile', async ({ page }) => {
    await page.getByRole('link', { name: 'Profile' }).click()
    await expect(page).toHaveURL(/\/profile$/)

    await page.getByLabel('First name').fill('Rear Admiral')
    await page.getByRole('button', { name: 'Save changes' }).click()

    await expect(page.getByText('Profile updated')).toBeVisible()
  })
})
