import { Link } from '@tanstack/react-router'
import { useEffect, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Play } from 'lucide-react'
import { TopBar, type Chip } from '@/components/site/topbar'
import { scheduleFeed, askedOnce, markAsked, ensurePermission } from '@/lib/notify'
import { settings } from '@/lib/settings'
import { Hero, HeroSkeleton } from '@/components/movie/hero'
import { Shelf, ShelfSkeleton } from '@/components/movie/shelf'
import { ErrorBox } from '@/components/ui/loading'
import { Img } from '@/components/ui/img-fade'
import { homepage, trending, type MovieItem } from '@/lib/api'
import { continueWatching, useHistory, useSaved } from '@/lib/library'


type Op = { title: string; banner?: { items: { subject: MovieItem | null }[] }; subjects?: (MovieItem | null)[] }
const shelfItems = (o: Op) => (o.banner?.items?.length ? o.banner.items.map((x) => x.subject) : o.subjects ?? []).filter((x): x is MovieItem => !!x && !!x.cover?.url)
const norm = (t?: string) => (t ?? '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim()

export function HomePage() {
  const { data: home, isLoading, error, refetch } = useQuery({ queryKey: ['home'], queryFn: homepage, staleTime: 5 * 60_000 })
  const { data: trends } = useQuery({ queryKey: ['trending', 30], queryFn: () => trending(30), staleTime: 5 * 60_000 })
  const hist = continueWatching(useHistory())
  const mine = useSaved().items
  const [chip, setChip] = useState<Chip>('all')
  const keep = (x: MovieItem) => chip === 'all' || (chip === 'series' ? x.subjectType === 2 : x.subjectType !== 2)

  // first launch: ask for notification permission; then keep the next two weeks of nudges scheduled with fresh titles
  const trendList = trends?.subjectList
  useEffect(() => {
    if (!trendList?.length) return
    const run = async () => {
      if (!askedOnce()) { markAsked(); if (!(await ensurePermission())) settings.set({ notifications: false }) }
      scheduleFeed(trendList)
    }
    run()
  }, [trendList])

  const ops = (home?.operatingList ?? []) as Op[]
  const banner = ops.find((o) => o.banner?.items?.length)
  const heroAll = banner ? shelfItems(banner) : (home?.topPickList ?? []).filter((x) => x.cover?.url)
  const heroItems = heroAll.filter(keep).length >= 2 ? heroAll.filter(keep) : heroAll
  const seen = new Set<string>(heroItems.map((x) => norm(x.title)))
  const shelves = ops.filter((o) => o !== banner).map((o) => ({
    title: o.title,
    items: shelfItems(o).filter(keep).filter((x) => { const k = norm(x.title); if (seen.has(k)) return false; seen.add(k); return true }),
  })).filter((s) => s.items.length > 2)

  return (
    <div className="pb-4">
      <TopBar chip={chip} onChip={setChip} />

      {isLoading ? <HeroSkeleton /> : heroItems.length > 0 && <Hero items={heroItems} />}

      <div className="mt-6">
        {hist.length > 0 && (
          <section className="mb-9 enter">
            <h2 className="mb-3 px-4 font-display text-lg font-bold md:px-8">Continue watching</h2>
            <div className="no-scrollbar flex gap-3 overflow-x-auto px-4 md:px-8">
              {hist.slice(0, 10).map(({ p, m }) => (
                <Link key={p.id} to="/watch/$id" params={{ id: p.id }} className="press glass relative block w-64 shrink-0 overflow-hidden rounded-3xl">
                  <Img src={m.cover?.url} alt={m.title} className="h-36 w-full" />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/85 to-transparent" />
                  <span className="glass absolute right-3 top-3 flex h-9 w-9 items-center justify-center rounded-full"><Play className="h-4 w-4 fill-white text-white" /></span>
                  <div className="absolute inset-x-3 bottom-3">
                    <p className="truncate text-sm font-bold text-white">{m.title}</p>
                    <div className="mt-2 h-1 overflow-hidden rounded-full bg-white/25"><div className="h-full rounded-full btn-brand" style={{ width: `${Math.min(100, (p.time / p.duration) * 100)}%` }} /></div>
                  </div>
                </Link>
              ))}
            </div>
          </section>
        )}

        {isLoading ? (<><ShelfSkeleton title="x" /><ShelfSkeleton title="x" /></>) : error ? (
          <ErrorBox message="Couldn't reach the catalogue. Check your connection." onRetry={() => refetch()} />
        ) : (
          <>
            {mine.length > 0 && chip === 'all' && <Shelf title="My list" items={mine} action={{ label: 'See all', to: '/saved' }} />}
            <Shelf title="Top 10 today" items={(trends?.subjectList ?? []).filter((x) => x.cover?.url).filter(keep).slice(0, 10)} ranked action={{ label: 'See all', to: '/trending' }} />
            {shelves.map((s) => <Shelf key={s.title} title={s.title} items={s.items} />)}
          </>
        )}
      </div>
    </div>
  )
}
