import { useQuery } from '@tanstack/react-query'
import { Search, X } from 'lucide-react'
import { useEffect, useState } from 'react'
import { searchSuggestions } from '@/lib/api'
import { cn } from '@/lib/cn'

export function SearchBar({ value, onSubmit, className }: { value: string; onSubmit: (q: string) => void; className?: string }) {
  const [q, setQ] = useState(value)
  const [open, setOpen] = useState(false)
  useEffect(() => setQ(value), [value])
  const { data: sugg } = useQuery({
    queryKey: ['suggestions', q], queryFn: () => searchSuggestions(q, 8),
    enabled: q.trim().length >= 2, staleTime: 30_000,
  })
  const go = (s: string) => { setOpen(false); onSubmit(s.trim()) }
  return (
    <div className={cn('relative', className)}>
      <div className="glass flex h-12 items-center gap-2.5 rounded-full px-4 focus-within:border-brand">
        <Search className="h-4 w-4 shrink-0 text-muted" />
        <input value={q} onChange={(e) => { setQ(e.target.value); setOpen(true) }} onFocus={() => setOpen(true)}
          onBlur={() => setTimeout(() => setOpen(false), 150)} onKeyDown={(e) => e.key === 'Enter' && go(q)}
          enterKeyHint="search" placeholder="Search movies & series…" aria-label="Search"
          className="h-full w-full bg-transparent text-sm outline-none placeholder:text-muted" />
        {q && <button onClick={() => { setQ(''); onSubmit('') }} aria-label="Clear" className="text-muted"><X className="h-4 w-4" /></button>}
      </div>
      {open && sugg && sugg.length > 0 && (
        <ul className="glass glass-strong absolute inset-x-0 top-14 z-50 overflow-hidden rounded-3xl py-1.5">
          {sugg.map((s) => (
            <li key={s}><button onMouseDown={() => go(s)} className="flex w-full items-center gap-2.5 px-4 py-2.5 text-left text-sm active:bg-white/10"><Search className="h-3.5 w-3.5 text-muted" />{s}</button></li>
          ))}
        </ul>
      )}
    </div>
  )
}
