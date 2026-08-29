import { AlertCircle } from 'lucide-react'

/** Form-level failure banner — the errors that belong to no single field. */
export function FormError({ message }: { message?: string | null }) {
  if (!message) return null

  return (
    <div
      role="alert"
      className="flex items-start gap-2 rounded-md border border-destructive/30 bg-destructive/10 p-3 text-sm"
    >
      <AlertCircle aria-hidden className="mt-0.5 h-4 w-4 shrink-0 text-destructive" />
      <span>{message}</span>
    </div>
  )
}
