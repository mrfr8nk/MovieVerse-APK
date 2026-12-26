import { Link } from '@tanstack/react-router'
import { useQueryClient } from '@tanstack/react-query'
import { Star } from 'lucide-react'
import { itemDetails, type MovieItem } from '@/lib/api'
import { Img } from '@/components/ui/img-fade'
import { cn } from '@/lib/cn'

export function MovieCard({ item, className, rank }: { item: MovieItem; className?: string; rank?: number }) {
  const qc = useQueryClient()
  const warm = () => { qc.prefetchQuery({ queryKey: ['details', item.subjectId], queryFn: () => itemDetails(item.subjectId, undefined) }) }
  const year = item.releaseDate ? item.releaseDate.slice(0, 4) : ''
  const rating = item.imdbRatingValue ? Number(item.imdbRatingValue) : 0
  return (
    <Link to="/title/$id" params={{ id: item.subjectId }} aria-label={item.title} onTouchStart={warm} onMouseEnter={warm}
      className={cn('press group relative block w-[8.4rem] shrink-0 snap-start sm:w-40', className)}>
      <div className="glass relative aspect-[2/3] overflow-hidden rounded-2xl p-0">
        <Img src={item.cover?.url} alt={item.title} className="absolute inset-0 rounded-2xl" />
        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-1/3 bg-gradient-to-t from-black/70 to-transparent" />
        {rating > 0 && (
          <span className="glass absolute left-2 top-2 inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-bold text-white">
            <Star className="h-3 w-3 fill-amber-300 text-amber-300" />{rating.toFixed(1)}
          </span>
        )}
        {item.subjectType === 2 && (
          <span className="btn-brand absolute right-2 top-2 rounded-full px-2 py-0.5 text-[9px] font-extrabold uppercase tracking-wider">Series</span>
        )}
        {rank != null && <span className="absolute bottom-1 left-2 font-display text-5xl font-black text-white/90 drop-shadow-lg">{rank}</span>}
      </div>
      <div className="mt-2 px-0.5">
        <h3 className="truncate text-[13px] font-semibold leading-tight">{item.title}</h3>
        <p className="mt-0.5 truncate text-[11px] text-muted">{[year, item.genre?.split(',')[0]].filter(Boolean).join(' · ')}</p>
      </div>
    </Link>
  )
}
