import { useQuery } from '@tanstack/react-query'
import { Container, PageHeader } from '@/components/ui/section'
import { CardGrid, CardGridSkeleton } from '@/components/movie/shelf'
import { ErrorBox } from '@/components/ui/loading'
import { trending } from '@/lib/api'

export function TrendingPage() {
  const { data, isLoading, error, refetch } = useQuery({ queryKey: ['trending', 60], queryFn: () => trending(60), staleTime: 5 * 60_000 })
  const items = (data?.subjectList ?? []).filter((x) => x.cover?.url)
  return (
    <Container>
      <PageHeader title="Trending" subtitle="What everyone is watching right now" />
      {isLoading ? <CardGridSkeleton count={18} /> : error ? <ErrorBox message="Couldn't load trending titles." onRetry={() => refetch()} /> : <CardGrid items={items} />}
    </Container>
  )
}
