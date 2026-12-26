import { useEffect, useState } from 'react'
import { Link } from '@tanstack/react-router'
import { Download, Play, Search } from 'lucide-react'
import { useDownloads } from '@/lib/downloader'
import { cn } from '@/lib/cn'
import { site } from '@/site'

export type Chip = 'all' | 'movies' | 'series'

/** Netflix-style header: transparent over the hero, turns into glass once you scroll. */
export function TopBar({ chip, onChip }: { chip: Chip; onChip: (c: Chip) => void }) {
  const [solid, setSolid] = useState(false)
  const active = useDownloads().items.filter((d) => d.state === 'pending' || d.state === 'running').length
  useEffect(() => {
    const el = document.getElementById('scroller')
    if (!el) return
    const on = () => setSolid(el.scrollTop > 40)
    on(); el.addEventListener('scroll', on, { passive: true })
    return () => el.removeEventListener('scroll', on)
  }, [])
  return (
    <header className={cn('sticky top-0 z-30 transition-all duration-300', solid ? 'topbar-solid' : '')}>
      <div className="flex h-14 items-center justify-between px-4 md:px-8">
        <Link to="/" className="flex items-center gap-2.5" aria-label={site.name}>
          <span className="btn-brand flex h-9 w-9 items-center justify-center rounded-xl"><Play className="ml-0.5 h-4 w-4 fill-current" /></span>
          <span className="font-display text-xl font-extrabold tracking-tight text-gradient">{site.name}</span>
        </Link>
        <div className="flex items-center gap-2">
          <Link to="/saved" search={{ tab: 'downloads' }} aria-label="Downloads" className="press glass relative flex h-10 w-10 items-center justify-center rounded-full">
            <Download className="h-[18px] w-[18px]" />
            {active > 0 && <span className="btn-brand absolute -right-0.5 -top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full px-1 text-[9px] font-extrabold">{active}</span>}
          </Link>
          <Link to="/browse" search={{ q: '', type: 'MOVIES' }} aria-label="Search" className="press glass flex h-10 w-10 items-center justify-center rounded-full"><Search className="h-[18px] w-[18px]" /></Link>
        </div>
      </div>
      <div className="no-scrollbar flex h-11 items-center gap-2 overflow-x-auto px-4 md:px-8">
        {(['all', 'movies', 'series'] as const).map((c) => (
          <button key={c} onClick={() => onChip(c)} className={cn('press shrink-0 rounded-full px-4 py-1.5 text-[13px] font-bold capitalize', chip === c ? 'btn-brand' : 'glass')}>{c === 'all' ? 'All' : c === 'movies' ? 'Movies' : 'Series'}</button>
        ))}
        {['Action', 'Comedy', 'Horror', 'Romance', 'Sci-Fi', 'Thriller', 'Animation', 'Drama', 'Anime', 'Crime'].map((g) => (
          <Link key={g} to="/browse" search={{ q: g, type: 'MOVIES' }} className="press glass shrink-0 rounded-full px-3.5 py-1.5 text-[13px] font-semibold text-muted">{g}</Link>
        ))}
      </div>
    </header>
  )
}
