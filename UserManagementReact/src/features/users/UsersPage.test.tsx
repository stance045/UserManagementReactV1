import { HttpResponse, http } from 'msw'
import { describe, expect, it } from 'vitest'
import { screen, waitFor, waitForElementToBeRemoved, within } from '@testing-library/react'
import { renderWithProviders } from '@/test/utils'
import { server } from '@/test/server'
import { resetStore } from '@/test/handlers'
import { makeUsers } from '@/test/fixtures'
import UsersPage from './UsersPage'

async function renderUsersPage(route = '/users') {
  const result = renderWithProviders(<UsersPage />, { route })
  await waitForElementToBeRemoved(() => screen.queryByLabelText('Loading users'))
  return result
}

describe('UsersPage', () => {
  it('renders a page of server data', async () => {
    await renderUsersPage()

    expect(await screen.findByText('User1 Test')).toBeInTheDocument()
    // Default page size is 10 — the header row makes 11.
    expect(screen.getAllByRole('row')).toHaveLength(11)
    expect(screen.getByText(/showing 1–10 of 23 users/i)).toBeInTheDocument()
  })

  it('reads its filters out of the URL', async () => {
    await renderUsersPage('/users?search=User7&pageSize=25')

    await waitFor(() => expect(screen.getByText('User7 Test')).toBeInTheDocument())
    expect(screen.queryByText('User1 Test')).not.toBeInTheDocument()
    expect(screen.getByLabelText(/search/i)).toHaveValue('User7')
  })

  it('sends a debounced search to the API and resets to page one', async () => {
    const requests: string[] = []
    server.events.on('request:start', ({ request }) => {
      if (request.url.includes('/api/v1/users?')) requests.push(request.url)
    })

    const { user } = await renderUsersPage('/users?page=2')

    await user.type(screen.getByLabelText(/search/i), 'User3')

    await waitFor(
      () => {
        const last = requests.at(-1) ?? ''
        expect(last).toContain('search=User3')
        expect(last).toContain('pageNumber=1')
      },
      { timeout: 3000 },
    )
  })

  it('pages server-side rather than slicing locally', async () => {
    const { user } = await renderUsersPage()

    await user.click(screen.getByRole('button', { name: 'Page 3' }))

    await waitFor(() => expect(screen.getByText(/showing 21–23 of 23/i)).toBeInTheDocument())
    // Page 3 of 23 at size 10 holds exactly three rows.
    expect(screen.getAllByRole('row')).toHaveLength(4)
  })

  it('toggles sort direction on repeated header clicks', async () => {
    const requests: string[] = []
    server.events.on('request:start', ({ request }) => {
      if (request.url.includes('/api/v1/users?')) requests.push(request.url)
    })

    const { user } = await renderUsersPage()

    await user.click(screen.getByRole('button', { name: /email/i }))
    await waitFor(() => expect(requests.at(-1)).toContain('sortOrder=asc'))

    await user.click(screen.getByRole('button', { name: /email/i }))
    await waitFor(() => expect(requests.at(-1)).toContain('sortOrder=desc'))
  })

  it('toggles a user status and reflects the new state', async () => {
    const { user } = await renderUsersPage()

    // Scope to the table: the success toast repeats the user's name.
    const table = within(screen.getByRole('table'))
    const row = table.getByText('User2 Test').closest('tr')!
    expect(within(row).getByText('Active')).toBeInTheDocument()

    await user.click(within(row).getByRole('button', { name: /deactivate/i }))

    await waitFor(() => {
      const updated = within(screen.getByRole('table')).getByText('User2 Test').closest('tr')!
      expect(within(updated).getByText('Inactive')).toBeInTheDocument()
    })
  })

  it('asks for confirmation before deleting and then removes the row', async () => {
    const { user } = await renderUsersPage()

    const row = screen.getByText('User2 Test').closest('tr')!
    await user.click(within(row).getByRole('button', { name: /delete user2 test/i }))

    const dialog = await screen.findByRole('dialog')
    expect(within(dialog).getByText(/permanently removed/i)).toBeInTheDocument()

    await user.click(within(dialog).getByRole('button', { name: /^delete user$/i }))

    await waitFor(() => expect(screen.queryByText('User2 Test')).not.toBeInTheDocument())
  })

  it('shows an empty state when the filters match nothing', async () => {
    await renderUsersPage('/users?search=nobody-matches-this')

    expect(await screen.findByText(/no users match those filters/i)).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /clear filters/i })).toBeInTheDocument()
  })

  it('shows an error state with the API message and can retry', async () => {
    server.use(
      http.get('/api/v1/users', () =>
        HttpResponse.json(
          { status: 500, title: 'An unexpected error occurred.', detail: 'Database is down.' },
          { status: 500 },
        ),
      ),
    )

    const { user } = renderWithProviders(<UsersPage />, { route: '/users' })

    expect(await screen.findByRole('alert')).toHaveTextContent('Database is down.')

    // Restore the healthy handler, then confirm retry actually re-fetches.
    resetStore(makeUsers(3))
    server.resetHandlers()
    await user.click(screen.getByRole('button', { name: /try again/i }))

    expect(await screen.findByText('User1 Test')).toBeInTheDocument()
  })
})
