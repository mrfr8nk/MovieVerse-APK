import { Link, useRouterState } from '@tanstack/react-router'
import { Bookmark, Compass, Flame, Home, Settings } from 'lucide-react'
import { motion } from 'motion/react'
import { cn } from '@/lib/cn'
import { fmtSpeed, useDownloads } from '@/lib/downloader'

const tabs = [
  { to: '/', label: 'Home', icon: Home },
  { to: '/browse', label: 'Browse', icon: Compass },
  { to: '/trending', label: 'Hot', icon: Flame },
  { to: '/saved', label: 'Library', icon: Bookmark },
  { to: '/settings', label: 'More', icon: Settings },
] as const

/** Floating liquid-glass tab bar. */
export function TabBar() {
  const path = useRouterState({ select: (s) => s.location.pathname })
  const dls = useDownloads().items.filter((d) => d.state === 'pending' || d.state === 'running')
  const speed = dls.reduce((a, d) => a + d.speed, 0)
  const active = (to: string) => (to === '/' ? path === '/' : path.startsWith(to))
  return (
    <nav aria-label="Primary" className="pointer-events-none fixed inset-x-0 bottom-0 z-40 flex justify-center px-4 pb-[calc(env(safe-area-inset-bottom,0px)+0.75rem)]">
      {dls.length > 0 && path !== '/saved' && (
        <Link to="/saved" search={{ tab: 'downloads' }} className="glass glass-tint enter pointer-events-auto absolute -top-9 rounded-full px-4 py-1.5 text-[11px] font-bold">↓ {dls.length} downloading · {fmtSpeed(speed)}</Link>
      )}
      <div className="glass glass-strong pointer-events-auto flex w-full max-w-md items-center justify-between rounded-full p-1.5">
        {tabs.map(({ to, label, icon: Icon }) => {
          const on = active(to)
          return (
            <Link key={to} to={to} search={to === '/saved' ? { tab: 'list' } : to === '/browse' ? { q: '', type: 'MOVIES' } : undefined} aria-label={label} className="relative flex h-14 flex-1 flex-col items-center justify-center gap-0.5 rounded-full">
              {on && <motion.span layoutId="tab-pill" className="glass glass-tint absolute inset-0 rounded-full" transition={{ type: 'spring', stiffness: 420, damping: 34 }} />}
              {to === '/saved' && dls.length > 0 && <span className="btn-brand absolute right-3 top-1.5 flex h-4 min-w-4 items-center justify-center rounded-full px-1 text-[9px] font-extrabold">{dls.length}</span>}
              <Icon className={cn('relative h-[21px] w-[21px] transition-colors', on ? 'text-ink' : 'text-muted')} strokeWidth={on ? 2.4 : 2} />
              <span className={cn('relative text-[10px] font-semibold tracking-wide transition-colors', on ? 'text-ink' : 'text-muted')}>{label}</span>
            </Link>
          )
        })}
      </div>
    </nav>
  )
}
