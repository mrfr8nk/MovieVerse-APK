import { useEffect, useState } from 'react'
import { Link } from '@tanstack/react-router'
import { AnimatePresence, motion } from 'motion/react'
import { Info, Play, Star } from 'lucide-react'
import type { MovieItem } from '@/lib/api'
import { Skeleton } from '@/components/ui/loading'
import { cn } from '@/lib/cn'

export function HeroSkeleton() {
  return <div className="px-4 pt-4 md:px-8"><Skeleton className="h-[26rem] w-full rounded-[2rem] md:h-[30rem]" /></div>
}

/** Auto-advancing, swipeable featured carousel. */
export function Hero({ items }: { items: MovieItem[] }) {
  const [i, setI] = useState(0)
  const list = items.slice(0, 6)
  useEffect(() => {
    if (list.length < 2) return
    const t = setInterval(() => setI((x) => (x + 1) % list.length), 6000)
    return () => clearInterval(t)
  }, [list.length, i])
  if (list.length === 0) return null
  const m = list[i % list.length]
  const rating = m.imdbRatingValue ? Number(m.imdbRatingValue) : 0
  const go = (d: number) => setI((x) => (x + d + list.length) % list.length)

  return (
    <div className="px-4 pt-4 md:px-8">
      <div className="glass relative h-[26rem] overflow-hidden rounded-[2rem] md:h-[30rem]">
        <AnimatePresence mode="popLayout">
          <motion.div key={m.subjectId} className="absolute inset-0" drag="x" dragConstraints={{ left: 0, right: 0 }} dragElastic={0.25}
            onDragEnd={(_, info) => { if (info.offset.x < -60) go(1); else if (info.offset.x > 60) go(-1) }}
            initial={{ opacity: 0, scale: 1.08 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.7 }}>
            {m.cover?.url && <img src={m.cover.url} alt="" draggable={false} className="h-full w-full object-cover" />}
            <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/30 to-black/10" />
          </motion.div>
        </AnimatePresence>

        <div className="absolute inset-x-0 bottom-0 p-5 md:p-8">
          <AnimatePresence mode="wait">
            <motion.div key={m.subjectId} initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} transition={{ duration: 0.4 }}>
              <div className="mb-2 flex flex-wrap items-center gap-2 text-xs font-semibold text-white/85">
                <span className="glass rounded-full px-2.5 py-1">{m.subjectType === 2 ? 'Series' : 'Movie'}</span>
                {m.releaseDate && <span>{m.releaseDate.slice(0, 4)}</span>}
                {m.genre && <span className="truncate">{m.genre.split(',').slice(0, 2).join(' · ')}</span>}
                {rating > 0 && <span className="inline-flex items-center gap-1"><Star className="h-3.5 w-3.5 fill-amber-300 text-amber-300" />{rating.toFixed(1)}</span>}
              </div>
              <h2 className="line-clamp-2 font-display text-3xl font-extrabold leading-tight text-white md:text-5xl">{m.title}</h2>
              {m.description && <p className="mt-2 line-clamp-2 max-w-xl text-sm text-white/70">{m.description}</p>}
              <div className="mt-4 flex items-center gap-3">
                <Link to="/watch/$id" params={{ id: m.subjectId }} className="press btn-brand inline-flex items-center gap-2 rounded-full px-6 py-3 text-sm font-bold">
                  <Play className="h-4 w-4 fill-current" /> Play
                </Link>
                <Link to="/title/$id" params={{ id: m.subjectId }} className="press glass inline-flex items-center gap-2 rounded-full px-5 py-3 text-sm font-semibold text-white">
                  <Info className="h-4 w-4" /> Details
                </Link>
                <div className="ml-auto flex gap-1.5">
                  {list.map((_, k) => <button key={k} aria-label={`Slide ${k + 1}`} onClick={() => setI(k)} className={cn('h-1.5 rounded-full transition-all', k === i ? 'w-6 bg-white' : 'w-1.5 bg-white/40')} />)}
                </div>
              </div>
            </motion.div>
          </AnimatePresence>
        </div>
      </div>
    </div>
  )
}
