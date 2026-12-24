import { useRouter } from '@tanstack/react-router'
import { Bookmark, CheckCircle2, Download, FolderOpen, Trash2, X, XCircle } from 'lucide-react'
import { Container, PageHeader } from '@/components/ui/section'
import { CardGrid } from '@/components/movie/shelf'
import { Empty } from '@/components/ui/loading'
import { Img } from '@/components/ui/img-fade'
import { useSaved } from '@/lib/library'
import { cancelDownload, fmtSpeed, openDownload, removeDownload, useDownloads, type Dl } from '@/lib/downloader'
import { fmtSize } from '@/lib/api'
import { cn } from '@/lib/cn'

function DlRow({ d }: { d: Dl }) {
  const live = d.state === 'pending' || d.state === 'running' || d.state === 'paused'
  const pct = d.total > 0 ? Math.min(100, (d.downloaded / d.total) * 100) : 0
  return (
    <div className="glass flex gap-3 rounded-3xl p-3 enter">
      <Img src={d.cover} alt={d.title} className="h-24 w-16 shrink-0 rounded-2xl" />
      <div className="flex min-w-0 flex-1 flex-col justify-between">
        <div>
          <p className="truncate text-sm font-bold">{d.title}</p>
          <p className="mt-0.5 flex flex-wrap items-center gap-x-2 text-[11px] text-muted">
            <span className="rounded-full bg-brand/20 px-2 py-0.5 font-bold text-brand">{d.quality}</span>
            <span>{d.total > 0 ? fmtSize(d.total) : 'Size unknown'}</span>
          </p>
        </div>
        {live ? (
          <div>
            <div className="h-1.5 overflow-hidden rounded-full bg-line">
              <div className={cn('h-full rounded-full btn-brand transition-all', d.total === 0 && 'w-1/3 animate-pulse')} style={d.total > 0 ? { width: `${pct}%` } : undefined} />
            </div>
            <p className="mt-1.5 flex justify-between text-[11px] font-semibold text-muted">
              <span>{d.state === 'pending' ? 'Connecting…' : d.state === 'paused' ? 'Waiting for network…' : `${fmtSize(d.downloaded)}${d.total ? ` / ${fmtSize(d.total)}` : ''} · ${Math.round(pct)}%`}</span>
              <span className="text-ink">{d.state === 'running' ? fmtSpeed(d.speed) : ''}</span>
            </p>
          </div>
        ) : d.state === 'done' ? (
          <p className="flex items-center gap-1 text-[11px] font-semibold text-ok"><CheckCircle2 className="h-3.5 w-3.5" /> Saved to phone · Downloads/MovieVerse</p>
        ) : (
          <p className="flex items-center gap-1 text-[11px] font-semibold text-danger"><XCircle className="h-3.5 w-3.5" /> {d.state === 'missing' ? 'Interrupted — start it again' : d.error || 'Download failed'}</p>
        )}
      </div>
      <div className="flex flex-col justify-between">
        <button aria-label={live ? 'Cancel' : 'Remove'} onClick={() => (live ? cancelDownload(d.id) : removeDownload(d.id))} className="press glass flex h-8 w-8 items-center justify-center rounded-full">
          {live ? <X className="h-4 w-4" /> : <Trash2 className="h-4 w-4" />}
        </button>
        {d.state === 'done' && d.uri && <button aria-label="Open" onClick={() => openDownload(d.uri ?? '').catch(() => {})} className="press btn-brand flex h-8 w-8 items-center justify-center rounded-full"><FolderOpen className="h-4 w-4" /></button>}
      </div>
    </div>
  )
}

export function SavedPage() {
  const router = useRouter()
  const tab = (router.state.location.search as { tab?: string }).tab === 'downloads' ? 'downloads' : 'list'
  const { items } = useSaved()
  const dls = useDownloads().items
  const set = (t: 'list' | 'downloads') => router.navigate({ to: '/saved', search: { tab: t }, replace: true })

  return (
    <Container>
      <PageHeader title="Library" subtitle="Your list and downloads" />
      <div className="glass mb-5 inline-flex rounded-full p-1">
        {([['list', 'My list', items.length], ['downloads', 'Downloads', dls.length]] as const).map(([k, label, n]) => (
          <button key={k} onClick={() => set(k)} className={cn('rounded-full px-5 py-2 text-xs font-bold', tab === k ? 'btn-brand' : 'text-muted')}>{label}{n > 0 ? ` · ${n}` : ''}</button>
        ))}
      </div>
      {tab === 'list' ? (
        items.length === 0
          ? <Empty icon={<Bookmark className="h-7 w-7" />} title="Nothing saved yet" hint="Tap the bookmark on any movie or series to keep it here." />
          : <CardGrid items={items} />
      ) : dls.length === 0 ? (
        <Empty icon={<Download className="h-7 w-7" />} title="No downloads yet" hint="Downloads save straight to your phone's Downloads/MovieVerse folder." />
      ) : (
        <div className="space-y-3">{dls.map((d) => <DlRow key={d.id} d={d} />)}</div>
      )}
    </Container>
  )
}
