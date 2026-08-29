import { createContext } from 'react'

export type ToastVariant = 'success' | 'error' | 'info'

export interface Toast {
  id: string
  title: string
  description?: string
  variant: ToastVariant
}

export interface ToastContextValue {
  toasts: Toast[]
  toast: (input: Omit<Toast, 'id'> | string) => string
  success: (title: string, description?: string) => string
  error: (title: string, description?: string) => string
  dismiss: (id: string) => void
}

// Split out from the provider so fast-refresh keeps working on the component file.
export const ToastContext = createContext<ToastContextValue | null>(null)
