import { setupWorker } from 'msw/browser'
import { handlers } from './handlers'

/** Browser worker, started from `main.tsx` when VITE_ENABLE_MOCKS=true. */
export const worker = setupWorker(...handlers)
