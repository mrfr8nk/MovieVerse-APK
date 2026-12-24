import type { ReactNode } from 'react'
import { RefreshCw, WifiOff } from 'lucide-react'
import { cn } from '@/lib/cn'

export function Spinner({ className }: { className?: string }) {
  return <div role="status" aria-label="Loading" className={cn('h-6 w-6 animate-spin rounded-full border-2 border-line border-t-brand', className)} />
}

export function Skeleton({ className }: { className?: string }) {
  return <div className={cn('shimmer rounded-2xl', className)} />
}

export function Center({ children, label }: { children?: ReactNode; label?: string }) {
  return (
    <div className="flex min-h-[40vh] flex-col items-center justify-center gap-3">
      {children ?? (<><Spinner />{label && <p className="text-sm text-muted">{label}</p>}</>)}
    </div>
  )
}

export function ErrorBox({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return (
    <div className="mx-auto my-10 flex max-w-sm flex-col items-center gap-3 rounded-3xl glass p-7 text-center enter">
      <span className="flex h-12 w-12 items-center justify-center rounded-full glass-strong glass"><WifiOff className="h-5 w-5 text-danger" /></span>
      <p className="text-sm text-muted">{message}</p>
      {onRetry && (
        <button onClick={onRetry} className="press btn-brand inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-sm font-semibold">
          <RefreshCw className="h-4 w-4" /> Try again
        </button>
      )}
    </div>
  )
}

export function Empty({ icon, title, hint }: { icon: ReactNode; title: string; hint?: string }) {
  return (
    <div className="mx-auto my-14 flex max-w-xs flex-col items-center gap-3 text-center enter">
      <span className="flex h-16 w-16 items-center justify-center rounded-full glass text-muted">{icon}</span>
      <p className="font-display text-lg font-semibold">{title}</p>
      {hint && <p className="text-sm text-muted">{hint}</p>}
    </div>
  )
}
