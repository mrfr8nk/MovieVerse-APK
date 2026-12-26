import { useState } from 'react'
import { Bell, Check, Code2, Eye, EyeOff, Film, Globe, KeyRound, Palette, Trash2, Vibrate } from 'lucide-react'
import { Container, PageHeader } from '@/components/ui/section'
import { ACCENTS, applySettings, settings, type Theme } from '@/lib/settings'
import { clearHistory, clearSaved } from '@/lib/library'
import { getHostifyKey, persistHostifyKey, setHostifyKey } from '@/lib/hostify'
import { impact, success } from '@/lib/haptics'
import { cancelFeed, ensurePermission, scheduleFeed, testNotification } from '@/lib/notify'
import { useQueryClient } from '@tanstack/react-query'
import type { MovieItem } from '@/lib/api'
import { site } from '@/site'
import { cn } from '@/lib/cn'

function Card({ title, icon, children }: { title: string; icon: React.ReactNode; children: React.ReactNode }) {
  return (
    <section className="glass mb-4 rounded-3xl p-5 enter">
      <h2 className="mb-4 flex items-center gap-2 font-display text-sm font-bold uppercase tracking-wider text-muted">{icon}{title}</h2>
      {children}
    </section>
  )
}

function Toggle({ on, onChange, label, hint, icon }: { on: boolean; onChange: (v: boolean) => void; label: string; hint?: string; icon?: React.ReactNode }) {
  return (
    <button onClick={() => onChange(!on)} role="switch" aria-checked={on} className="flex w-full items-center gap-3 py-2 text-left">
      {icon}
      <span className="flex-1"><span className="block text-sm font-semibold">{label}</span>{hint && <span className="block text-xs text-muted">{hint}</span>}</span>
      <span className={cn('relative h-7 w-12 rounded-full transition-colors', on ? 'bg-brand' : 'bg-line')}>
        <span className={cn('absolute top-0.5 h-6 w-6 rounded-full bg-white shadow transition-all', on ? 'left-[1.5rem]' : 'left-0.5')} />
      </span>
    </button>
  )
}

export function SettingsPage() {
  const s = settings.use()
  const qc = useQueryClient()
  const [key, setKey] = useState(getHostifyKey())
  const [show, setShow] = useState(false)
  const [done, setDone] = useState('')
  const flash = (m: string) => { setDone(m); success(); setTimeout(() => setDone(''), 1800) }
  const update = (p: Parameters<typeof settings.set>[0]) => { settings.set(p); applySettings() }

  return (
    <Container>
      <PageHeader title="More" subtitle={`${site.name} v${site.version}`} />

      <Card title="Appearance" icon={<Palette className="h-4 w-4" />}>
        <p className="mb-2 text-xs text-muted">Theme</p>
        <div className="glass mb-5 inline-flex rounded-full p-1">
          {(['dark', 'light'] as Theme[]).map((t) => (
            <button key={t} onClick={() => update({ theme: t })} className={cn('rounded-full px-6 py-2 text-xs font-bold capitalize', s.theme === t ? 'btn-brand' : 'text-muted')}>{t}</button>
          ))}
        </div>
        <p className="mb-2 text-xs text-muted">Accent colour</p>
        <div className="flex gap-3">
          {ACCENTS.map((a) => (
            <button key={a.id} aria-label={a.id} onClick={() => update({ accent: a.id })} style={{ background: a.color }}
              className={cn('press flex h-11 w-11 items-center justify-center rounded-full ring-offset-2 ring-offset-canvas', s.accent === a.id && 'ring-2 ring-ink')}>
              {s.accent === a.id && <Check className="h-5 w-5 text-white drop-shadow" />}
            </button>
          ))}
        </div>
      </Card>

      <Card title="Experience" icon={<Film className="h-4 w-4" />}>
        <Toggle on={s.haptics} onChange={(v) => { update({ haptics: v }); if (v) impact('medium') }} label="Haptic feedback" hint="Subtle vibration on taps" icon={<Vibrate className="h-5 w-5 text-brand" />} />
        <Toggle on={s.notifications} onChange={async (v) => {
          if (v && !(await ensurePermission())) { flash('Allow notifications in Android settings'); return }
          update({ notifications: v })
          if (v) { const t = qc.getQueryData<{ subjectList: MovieItem[] }>(['trending', 30]); if (t) scheduleFeed(t.subjectList) } else cancelFeed()
        }} label="Discover notifications" hint="Twice a day: what's trending and worth watching" icon={<Bell className="h-5 w-5 text-brand" />} />
        {s.notifications && <button onClick={async () => { const t = qc.getQueryData<{ subjectList: MovieItem[] }>(['trending', 30]); flash((await testNotification(t?.subjectList?.[0]?.title)) ? 'Test sent — arrives in 3s' : 'Notifications blocked') }} className="press glass mb-1 ml-8 rounded-full px-4 py-1.5 text-[11px] font-bold">Send test notification</button>}
        <Toggle on={s.autoplay} onChange={(v) => update({ autoplay: v })} label="Autoplay" hint="Start playing as soon as a title opens" icon={<Bell className="h-5 w-5 text-brand" />} />
      </Card>

      <Card title="Streaming source" icon={<KeyRound className="h-4 w-4" />}>
        <p className="mb-3 text-xs text-muted">A built-in streaming key is active. Paste your own key to override it.</p>
        <div className="glass flex items-center gap-2 rounded-full px-4">
          <input type={show ? 'text' : 'password'} value={key} onChange={(e) => setKey(e.target.value)} placeholder="x-api-key" autoCapitalize="none" autoCorrect="off" spellCheck={false}
            className="h-12 w-full bg-transparent text-sm outline-none placeholder:text-muted" />
          <button onClick={() => setShow((v) => !v)} aria-label="Show key" className="text-muted">{show ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}</button>
        </div>
        <button onClick={() => { setHostifyKey(key); persistHostifyKey(key.trim()); flash('Key saved') }} className="press btn-brand mt-3 rounded-full px-6 py-2.5 text-sm font-bold">Save key</button>
        {done === 'Key saved' && <span className="ml-3 text-xs font-semibold text-ok">Saved ✓</span>}
      </Card>

      <Card title="Data" icon={<Trash2 className="h-4 w-4" />}>
        <div className="flex flex-wrap gap-2">
          <button onClick={() => { clearHistory(); flash('History cleared') }} className="press glass rounded-full px-5 py-2.5 text-xs font-bold">Clear watch history</button>
          <button onClick={() => { clearSaved(); flash('List cleared') }} className="press glass rounded-full px-5 py-2.5 text-xs font-bold">Clear my list</button>
        </div>
        {done && done !== 'Key saved' && <p className="mt-3 text-xs font-semibold text-ok">{done} ✓</p>}
      </Card>

      <Card title="About the developer" icon={<Code2 className="h-4 w-4" />}>
        <div className="flex items-center gap-4">
          <span className="btn-brand flex h-16 w-16 shrink-0 items-center justify-center rounded-full font-display text-2xl font-extrabold">DM</span>
          <div className="min-w-0">
            <p className="font-display text-lg font-extrabold leading-tight">Darrell Mucheri</p>
            <p className="text-xs text-muted">Software developer · Harare, Zimbabwe</p>
          </div>
        </div>
        <p className="mt-4 text-sm leading-relaxed text-muted">
          I build apps, AI products and brands. I'm the founder of <b className="text-ink">Fundo AI</b>, an AI study platform on WhatsApp and the web, and of <b className="text-ink">Synapex Developers</b>.
          MovieVerse is built with React, Capacitor and a lot of glass.
        </p>
        <div className="mt-4 flex flex-col gap-2">
          {[['Portfolio', 'darrellmucheri.com'], ['Frank SSH & more', 'mrfrankofc.com'], ['Fundo AI', 'fundoai.synapex.co.zw']].map(([label, host]) => (
            <a key={host} href={`https://${host}`} target="_blank" rel="noreferrer" className="press glass flex items-center justify-between rounded-2xl px-4 py-3 text-sm font-semibold">
              <span className="inline-flex items-center gap-2"><Globe className="h-4 w-4 text-brand" />{label}</span><span className="text-xs text-muted">{host}</span>
            </a>
          ))}
        </div>
        <p className="mt-4 text-xs text-muted">{site.name} v{site.version} · Android · Capacitor · React 19</p>
      </Card>

      <p className="pb-4 pt-2 text-center text-xs text-muted">{site.name} · built by Darrell Mucheri</p>
    </Container>
  )
}
