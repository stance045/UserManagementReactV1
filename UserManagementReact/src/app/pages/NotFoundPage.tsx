import { Link } from 'react-router-dom'
import { FileQuestion } from 'lucide-react'
import { buttonVariants } from '@/components/ui/button-variants'
import { cn } from '@/lib/utils'
import { useAuth } from '@/features/auth/useAuth'

export default function NotFoundPage() {
  const { isAuthenticated, isAdmin } = useAuth()
  const home = !isAuthenticated ? '/login' : isAdmin ? '/users' : '/profile'

  return (
    <div className="flex min-h-[60vh] flex-col items-center justify-center gap-4 p-8 text-center">
      <FileQuestion aria-hidden className="h-12 w-12 text-muted-foreground" />
      <div>
        <p className="text-4xl font-bold tracking-tight">404</p>
        <h1 className="mt-1 text-lg font-medium">Page not found</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          The page you asked for does not exist or has moved.
        </p>
      </div>
      <Link to={home} className={cn(buttonVariants({ variant: 'primary' }))}>
        Take me back
      </Link>
    </div>
  )
}
