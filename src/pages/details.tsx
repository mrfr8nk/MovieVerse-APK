import { Link, useParams, useRouter } from '@tanstack/react-router'
import { useQuery } from '@tanstack/react-query'
import { ArrowLeft, Bookmark, Calendar, Clock, Play, Share2, Star, Tv } from 'lucide-react'
import { useState } from 'react'
import { Shelf, ShelfSkeleton } from '@/components/movie/shelf'
import { Skeleton, ErrorBox } from '@/components/ui/loading'
import { Img } from '@/components/ui/img-fade'
import { itemDetails, recommendations, fmtDuration } from '@/lib/api'
import { isSaved, toggleSaved, useSaved } from '@/lib/library'
import { success } from '@/lib/haptics'
import { cn } from '@/lib/cn'

export function DetailsPage() {
  const { id } = useParams({ from: '/title/$id' })
  const router = useRouter()
  useSaved()
  const [toast, setToast] = useState('')
  const { data, isLoading, error, refetch } = useQuery({ queryKey: ['details', id], queryFn: () => itemDetails(id, undefined) })
  const { data: recs, isLoading: rLoading } = useQuery({ queryKey: ['recs', id], queryFn: () => recommendations(id, 14) })

  const back = (
    <button onClick={() => router.history.back()} aria-label="Back" className="press glass absolute left-4 top-4 z-10 flex h-11 w-11 items-center justify-center rounded-full">
      <ArrowLeft className="h-5 w-5" />
    </button>
  )

  if (isLoading) return (
    <div className="relative px-4 pt-20">{back}
      <div className="flex gap-4"><Skeleton className="aspect-[2/3] w-36 shrink-0" /><div className="flex-1 space-y-3 pt-2"><Skeleton className="h-7 w-4/5 rounded-full" /><Skeleton className="h-4 w-1/2 rounded-full" /><Skeleton className="h-4 w-2/3 rounded-full" /></div></div>
      <Skeleton className="mt-6 h-12 w-full rounded-full" /><Skeleton className="mt-6 h-24 w-full" />
    </div>
  )
  if (error || !data) return <div className="relative pt-16">{back}<ErrorBox message="Couldn't load this title." onRetry={() => refetch()} /></div>

  const m = data.subject
  const saved = isSaved(m.subjectId)
  const year = m.releaseDate?.slice(0, 4)
  const rating = m.imdbRatingValue ? Number(m.imdbRatingValue) : 0
  const seasons = (data.resource?.seasons ?? m.seasons ?? []).filter((s) => s.maxEp > 0)
  const say = (t: string) => { setToast(t); setTimeout(() => setToast(''), 1600) }

  return (
    <div className="pb-6">
      <div className="relative overflow-hidden">
        {m.cover?.url && <img src={m.cover.url} alt="" aria-hidden className="absolute inset-0 h-full w-full scale-125 object-cover opacity-40 blur-2xl" />}
        <div className="absolute inset-0 bg-gradient-to-b from-transparent via-canvas/60 to-canvas" />
        {back}
        <div className="relative mx-auto flex max-w-3xl gap-4 px-4 pb-6 pt-20 md:gap-8">
          <div className="glass w-36 shrink-0 overflow-hidden rounded-3xl p-0 sm:w-48"><Img src={m.cover?.url} alt={m.title} className="aspect-[2/3] w-full" /></div>
          <div className="min-w-0 flex-1 self-end">
            <div className="flex flex-wrap gap-1.5 text-[11px] font-semibold">
              {seasons.length > 0 && <span className="glass inline-flex items-center gap-1 rounded-full px-2.5 py-1"><Tv className="h-3 w-3" />{seasons.length} season{seasons.length > 1 ? 's' : ''}</span>}
              {year && <span className="glass inline-flex items-center gap-1 rounded-full px-2.5 py-1"><Calendar className="h-3 w-3" />{year}</span>}
              {fmtDuration(m.duration) && <span className="glass inline-flex items-center gap-1 rounded-full px-2.5 py-1"><Clock className="h-3 w-3" />{fmtDuration(m.duration)}</span>}
            </div>
            <h1 className="mt-3 font-display text-2xl font-extrabold leading-tight sm:text-4xl">{m.title}</h1>
            <div className="mt-2 flex flex-wrap items-center gap-x-3 text-sm text-muted">
              {rating > 0 && <span className="inline-flex items-center gap-1"><Star className="h-4 w-4 fill-amber-300 text-amber-300" /><b className="text-ink">{rating.toFixed(1)}</b></span>}
              {m.genre && <span className="truncate">{m.genre.split(',').slice(0, 3).join(' · ')}</span>}
            </div>
          </div>
        </div>
      </div>

      <div className="mx-auto max-w-3xl px-4">
        <div className="flex gap-2.5">
          <Link to="/watch/$id" params={{ id }} className="press btn-brand flex h-13 flex-1 items-center justify-center gap-2 rounded-full py-3.5 text-sm font-extrabold"><Play className="h-5 w-5 fill-current" /> Watch now</Link>
          <button onClick={() => { const a = toggleSaved(m); success(); say(a ? 'Added to My list' : 'Removed') }} aria-label="Save"
            className={cn('press glass flex h-[3.1rem] w-[3.1rem] items-center justify-center rounded-full', saved && 'glass-tint')}><Bookmark className={cn('h-5 w-5', saved && 'fill-current')} /></button>
          <button onClick={async () => { try { await navigator.share?.({ title: m.title, text: `Watch ${m.title} on MovieVerse` }) } catch { /* cancelled */ } }} aria-label="Share"
            className="press glass flex h-[3.1rem] w-[3.1rem] items-center justify-center rounded-full"><Share2 className="h-5 w-5" /></button>
        </div>

        <section className="glass mt-5 rounded-3xl p-5">
          <h2 className="mb-2 font-display text-sm font-bold uppercase tracking-wider text-muted">Storyline</h2>
          <p className="text-sm leading-relaxed">{m.description || 'No synopsis available.'}</p>
        </section>

        {data.stars?.length > 0 && (
          <section className="mt-6">
            <h2 className="mb-3 font-display text-lg font-bold">Cast</h2>
            <div className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4">
              {data.stars.slice(0, 12).map((c, i) => (
                <div key={c.name + i} className="glass shrink-0 rounded-2xl px-4 py-2.5"><p className="text-sm font-semibold">{c.name}</p><p className="text-[11px] text-muted">{c.role}</p></div>
              ))}
            </div>
          </section>
        )}
      </div>

      <div className="mt-8">
        {rLoading ? <ShelfSkeleton title="x" /> : <Shelf title="More like this" items={recs?.items?.filter((x) => x.cover?.url)} />}
      </div>

      {toast && <div className="glass glass-strong fixed inset-x-0 bottom-28 z-50 mx-auto w-fit rounded-full px-5 py-2.5 text-sm font-semibold enter">{toast}</div>}
    </div>
  )
}
