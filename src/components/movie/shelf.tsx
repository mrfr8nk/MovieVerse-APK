import type { ReactNode } from 'react'
import { ChevronRight } from 'lucide-react'
import { Link } from '@tanstack/react-router'
import type { MovieItem } from '@/lib/api'
import { MovieCard } from '@/components/movie/movie-card'
import { Skeleton } from '@/components/ui/loading'

export function Shelf({ title, items, children, ranked, action }: { title?: string; items?: MovieItem[]; children?: ReactNode; ranked?: boolean; action?: { label: string; to: '/trending' | '/browse' | '/saved' } }) {
  if (items && items.length === 0 && !children) return null
  return (
    <section className="mb-9 enter">
      {title && (
        <div className="mb-3 flex items-center justify-between px-4 md:px-8">
          <h2 className="font-display text-lg font-bold">{title}</h2>
          {action && <Link to={action.to} className="inline-flex items-center text-xs font-semibold text-brand">{action.label}<ChevronRight className="h-3.5 w-3.5" /></Link>}
        </div>
      )}
      {items && items.length > 0 ? (
        <div className="no-scrollbar flex snap-x gap-3 overflow-x-auto px-4 pb-1 md:px-8">
          {items.map((it, i) => <MovieCard key={it.subjectId} item={it} rank={ranked ? i + 1 : undefined} />)}
        </div>
      ) : children}
    </section>
  )
}

export function CardGrid({ items }: { items?: MovieItem[] }) {
  if (!items || items.length === 0) return null
  return (
    <div className="grid grid-cols-3 gap-x-3 gap-y-5 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-6">
      {items.map((it) => <MovieCard key={it.subjectId} item={it} className="w-full" />)}
    </div>
  )
}

export function CardGridSkeleton({ count = 12 }: { count?: number }) {
  return (
    <div className="grid grid-cols-3 gap-x-3 gap-y-5 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-6">
      {Array.from({ length: count }).map((_, i) => (
        <div key={i}><Skeleton className="aspect-[2/3] w-full" /><Skeleton className="mt-2 h-3 w-4/5 rounded-full" /><Skeleton className="mt-1.5 h-2.5 w-1/2 rounded-full" /></div>
      ))}
    </div>
  )
}

export function ShelfSkeleton({ title }: { title?: string }) {
  return (
    <section className="mb-9">
      {title && <Skeleton className="mx-4 mb-3 h-5 w-36 rounded-full md:mx-8" />}
      <div className="no-scrollbar flex gap-3 overflow-hidden px-4 md:px-8">
        {Array.from({ length: 6 }).map((_, i) => <Skeleton key={i} className="aspect-[2/3] w-[8.4rem] shrink-0 sm:w-40" />)}
      </div>
    </section>
  )
}
