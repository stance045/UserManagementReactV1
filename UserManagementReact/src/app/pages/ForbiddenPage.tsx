import { Link } from 'react-router-dom'
import { ShieldOff } from 'lucide-react'
import { buttonVariants } from '@/components/ui/button-variants'
import { cn } from '@/lib/utils'

export default function ForbiddenPage() {
  return (
    <div className="flex min-h-[60vh] flex-col items-center justify-center gap-4 p-8 text-center">
      <ShieldOff aria-hidden className="h-12 w-12 text-destructive" />
      <div>
        <p className="text-4xl font-bold tracking-tight">403</p>
        <h1 className="mt-1 text-lg font-medium">You do not have access to this page</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Administrator rights are required. Ask an admin if you think this is a mistake.
        </p>
      </div>
      <Link to="/profile" className={cn(buttonVariants({ variant: 'primary' }))}>
        Go to your profile
      </Link>
    </div>
  )
}
