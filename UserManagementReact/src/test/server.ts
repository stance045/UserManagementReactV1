import { setupServer } from 'msw/node'
import { handlers } from './handlers'

/** Node-side MSW instance used by Vitest. */
export const server = setupServer(...handlers)
