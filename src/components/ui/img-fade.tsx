import { useState } from 'react'
import { cn } from '@/lib/cn'

/** Image that shows a shimmer until loaded, then fades in. */
export function Img({ src, alt, className, fallback }: { src?: string; alt: string; className?: string; fallback?: string }) {
  const [ok, setOk] = useState(false)
  const [bad, setBad] = useState(!src)
  return (
    <div className={cn('relative overflow-hidden', !ok && 'shimmer', className)}>
      {!bad && (
        <img src={src} alt={alt} loading="lazy" decoding="async" onLoad={() => setOk(true)} onError={() => setBad(true)}
          className={cn('h-full w-full object-cover transition-opacity duration-500', ok ? 'opacity-100' : 'opacity-0')} />
      )}
      {bad && (
        <div className="absolute inset-0 flex items-center justify-center bg-gradient-to-br from-surface-2 to-surface p-3 text-center">
          <span className="font-display text-4xl font-bold text-muted/70">{(fallback ?? alt)?.[0]?.toUpperCase() ?? '?'}</span>
        </div>
      )}
    </div>
  )
}
