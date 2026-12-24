import { useRouter } from '@tanstack/react-router'
import { useInfiniteQuery, useQuery } from '@tanstack/react-query'
import { Compass, SearchX } from 'lucide-react'
import { Container, PageHeader } from '@/components/ui/section'
import { SearchBar } from '@/components/movie/search-bar'
import { CardGrid, CardGridSkeleton } from '@/components/movie/shelf'
import { Empty, ErrorBox, Spinner } from '@/components/ui/loading'
import { popularSearches, searchMovies, trending, type SubjectType } from '@/lib/api'
import { cn } from '@/lib/cn'

export function BrowsePage() {
  const router = useRouter()
  const s = router.state.location.search as { q: string; type: SubjectType }
  const query = (s.q ?? '').trim()
  const type = s.type ?? 'MOVIES'
  const nav = (q: string, t: SubjectType) => router.navigate({ to: '/browse', search: { q, type: t }, replace: true })

  const { data: pops } = useQuery({ queryKey: ['popular'], queryFn: popularSearches, staleTime: 10 * 60_000 })
  const { data: trends } = useQuery({ queryKey: ['trending', 36], queryFn: () => trending(36), staleTime: 5 * 60_000, enabled: !query })
  const res = useInfiniteQuery({
    queryKey: ['search', query, type],
    queryFn: ({ pageParam }) => searchMovies(query, type, pageParam, 24),
    initialPageParam: 1,
    getNextPageParam: (last, all) => (last.pager && Number(last.pager.nextPage) > all.length ? all.length + 1 : undefined),
    enabled: query.length > 0,
  })
  const items = res.data?.pages.flatMap((p) => p.items) ?? []

  return (
    <Container>
      <PageHeader title="Browse" subtitle="Search every movie & series" />
      <SearchBar value={query} onSubmit={(q) => nav(q, type)} />
      <div className="glass mt-3 inline-flex rounded-full p-1">
        {(['MOVIES', 'SERIES'] as const).map((k) => (
          <button key={k} onClick={() => nav(query, k)} className={cn('relative rounded-full px-5 py-2 text-xs font-bold transition-colors', type === k ? 'btn-brand' : 'text-muted')}>
            {k === 'MOVIES' ? 'Movies' : 'Series'}
          </button>
        ))}
      </div>

      <div className="mt-6">
        {!query ? (
          <>
            {pops && pops.length > 0 && (
              <div className="mb-7 enter">
                <h2 className="mb-3 font-display text-base font-bold">Popular searches</h2>
                <div className="flex flex-wrap gap-2">
                  {pops.slice(0, 10).map((w) => <button key={w} onClick={() => nav(w, type)} className="press glass rounded-full px-3.5 py-2 text-xs font-semibold">{w}</button>)}
                </div>
              </div>
            )}
            <h2 className="mb-3 flex items-center gap-2 font-display text-base font-bold"><Compass className="h-4 w-4 text-brand" /> Discover</h2>
            {trends ? <CardGrid items={trends.subjectList.filter((x) => x.cover?.url)} /> : <CardGridSkeleton />}
          </>
        ) : res.isLoading ? <CardGridSkeleton count={15} />
          : res.error ? <ErrorBox message="Couldn't load results." onRetry={() => res.refetch()} />
          : items.length === 0 ? <Empty icon={<SearchX className="h-7 w-7" />} title={`No matches for “${query}”`} hint={`Try another spelling or switch to ${type === 'MOVIES' ? 'series' : 'movies'}.`} />
          : (
            <>
              <CardGrid items={items} />
              {res.hasNextPage && (
                <div className="mt-8 flex justify-center">
                  <button onClick={() => res.fetchNextPage()} disabled={res.isFetchingNextPage} className="press glass inline-flex items-center gap-2 rounded-full px-7 py-3 text-sm font-bold">
                    {res.isFetchingNextPage ? <Spinner className="h-4 w-4" /> : null} Load more
                  </button>
                </div>
              )}
            </>
          )}
      </div>
    </Container>
  )
}
