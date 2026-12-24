import { Bookmark } from 'lucide-react'
import { Container, PageHeader } from '@/components/ui/section'
import { CardGrid } from '@/components/movie/shelf'
import { Empty } from '@/components/ui/loading'
import { useSaved } from '@/lib/library'

export function SavedPage() {
  const { items } = useSaved()
  return (
    <Container>
      <PageHeader title="My list" subtitle={items.length ? `${items.length} saved` : 'Titles you save show up here'} />
      {items.length === 0
        ? <Empty icon={<Bookmark className="h-7 w-7" />} title="Nothing saved yet" hint="Tap Save on any movie or series to keep it here." />
        : <CardGrid items={items} />}
    </Container>
  )
}
