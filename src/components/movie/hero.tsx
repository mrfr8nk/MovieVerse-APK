import { useEffect, useRef, useState } from 'react'
import { useNavigate } from '@tanstack/react-router'
import { Info, Play, Star } from 'lucide-react'
import type { MovieItem } from '@/lib/api'
import { Skeleton } from '@/components/ui/loading'
import { cn } from '@/lib/cn'

export function HeroSkeleton() {
  return <div className="-mt-[6.25rem]"><Skeleton className="h-[36rem] w-full rounded-none rounded-b-[2.5rem] md:h-[40rem]" /></div>
}

/**
 * Auto-advancing, swipeable featured carousel.
 * Deliberately simple (CSS cross-fade, plain touch handlers, no drag/transform layers)
 * so taps on Play / Details always register in the Android WebView.
 */
export function Hero({ items }: { items: MovieItem[] }) {
  const navigate = useNavigate()
  const [i, setI] = useState(0)
  const list = items.slice(0, 6)
  const startX = useRef<number | null>(null)
  useEffect(() => {
    if (list.length < 2) return
    const t = setInterval(() => setI((x) => (x + 1) % list.length), 6000)
    return () => clearInterval(t)
  }, [list.length, i])
  if (list.length === 0) return null
  const idx = i % list.length
  const m = list[idx]
  const rating = m.imdbRatingValue ? Number(m.imdbRatingValue) : 0
  const go = (d: number) => setI((x) => (x + d + list.length) % list.length)

  return (
    <div className="-mt-[6.25rem]">
      <div
        className="relative h-[36rem] overflow-hidden rounded-b-[2.5rem] bg-surface-2 shadow-2xl md:h-[40rem]"
        onTouchStart={(e) => { startX.current = e.touches[0].clientX }}
        onTouchEnd={(e) => {
          if (startX.current == null) return
          const dx = e.changedTouches[0].clientX - startX.current
          startX.current = null
          if (dx < -60) go(1); else if (dx > 60) go(-1)
        }}
      >
        {list.map((s, k) => (
          <img key={s.subjectId} src={s.cover?.url} alt="" draggable={false} aria-hidden
            className={cn('pointer-events-none absolute inset-0 h-full w-full object-cover object-top transition-opacity duration-700', k === idx ? 'opacity-100' : 'opacity-0')} />
        ))}
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/95 via-black/25 to-black/45" />

        <div key={m.subjectId} className="enter absolute inset-x-0 bottom-0 z-20 p-5 pb-7 md:p-8">
          <div className="mb-2 flex flex-wrap items-center gap-2 text-xs font-semibold text-white/85">
            <span className="rounded-full bg-white/20 px-2.5 py-1">{m.subjectType === 2 ? 'Series' : 'Movie'}</span>
            {m.releaseDate && <span>{m.releaseDate.slice(0, 4)}</span>}
            {m.genre && <span className="truncate">{m.genre.split(',').slice(0, 2).join(' · ')}</span>}
            {rating > 0 && <span className="inline-flex items-center gap-1"><Star className="h-3.5 w-3.5 fill-amber-300 text-amber-300" />{rating.toFixed(1)}</span>}
          </div>
          <h2 className="line-clamp-2 font-display text-3xl font-extrabold leading-tight text-white md:text-5xl">{m.title}</h2>
          {m.description && <p className="mt-2 line-clamp-2 max-w-xl text-sm text-white/70">{m.description}</p>}
          <div className="mt-4 flex items-center gap-3">
            <button type="button" onClick={() => navigate({ to: '/watch/$id', params: { id: m.subjectId } })}
              className="press btn-brand inline-flex items-center gap-2 rounded-full px-6 py-3 text-sm font-bold">
              <Play className="h-4 w-4 fill-current" /> Play
            </button>
            <button type="button" onClick={() => navigate({ to: '/title/$id', params: { id: m.subjectId } })}
              className="press inline-flex items-center gap-2 rounded-full border border-white/25 bg-white/20 px-5 py-3 text-sm font-semibold text-white">
              <Info className="h-4 w-4" /> Details
            </button>
            <div className="ml-auto flex gap-1.5">
              {list.map((_, k) => <button key={k} type="button" aria-label={`Slide ${k + 1}`} onClick={() => setI(k)} className={cn('h-1.5 rounded-full transition-all', k === idx ? 'w-6 bg-white' : 'w-1.5 bg-white/40')} />)}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
