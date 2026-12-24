import { useParams, useRouter } from '@tanstack/react-router'
import { useQuery } from '@tanstack/react-query'
import { useEffect, useMemo, useRef, useState } from 'react'
import Hls from 'hls.js'
import { ArrowLeft, Bookmark, Download, Loader2, TriangleAlert, Check } from 'lucide-react'
import { Skeleton, ErrorBox } from '@/components/ui/loading'
import { itemDetails, media, streamQuality, fmtSize, type DownloadEntry, type StreamEntry } from '@/lib/api'
import { hostifyMatch, pickOffer, resolveOffer, onHostifyKeyChange, hasHostifyKey, type HostifyMatch } from '@/lib/hostify'
import { getProgress, isSaved, saveProgress, toggleSaved, useSaved } from '@/lib/library'
import { settings } from '@/lib/settings'
import { success } from '@/lib/haptics'
import { startDownload } from '@/lib/downloader'
import { Link } from '@tanstack/react-router'
import { cn } from '@/lib/cn'

interface Source { label: string; url: string; isHls: boolean }

/** Player: Hostify stream first (matched by title), extra qualities as alternates. Resumes where you left off. */
export function WatchPage() {
  const { id } = useParams({ from: '/watch/$id' })
  const router = useRouter()
  useSaved()
  const { data, isLoading, error, refetch } = useQuery({ queryKey: ['details', id], queryFn: () => itemDetails(id, undefined) })
  const m = data?.subject
  const dp = m?.detailPath ?? ''
  const seasons = useMemo(() => (data?.resource?.seasons ?? m?.seasons ?? []).filter((s) => s.maxEp > 0), [data, m])
  const isSeries = seasons.length > 0

  const resume = getProgress(id)
  const [season, setSeason] = useState(resume?.season ?? 0)
  const [episode, setEpisode] = useState(resume?.episode ?? 0)
  useEffect(() => { if (isSeries && season === 0) { setSeason(seasons[0].se); setEpisode(1) } }, [isSeries, seasons, season])

  const mb = useQuery({ queryKey: ['media', id, dp, season, episode], queryFn: () => media(id, dp, season, episode), enabled: !!m && dp !== '' && (!isSeries || season > 0) })

  // Hostify
  const [connected, setConnected] = useState(hasHostifyKey())
  useEffect(() => onHostifyKeyChange(() => setConnected(hasHostifyKey())), [])
  const [hf, setHf] = useState<HostifyMatch | null>(null)
  const [hfRes, setHfRes] = useState<{ stream?: Source; download?: string; busy?: boolean }>({})
  useEffect(() => {
    if (!m || !connected) { setHf(null); return }
    let alive = true
    hostifyMatch(m.title, m.releaseDate?.slice(0, 4)).then((r) => { if (alive) setHf(r) }).catch(() => {})
    return () => { alive = false }
  }, [m, connected])
  useEffect(() => {
    if (!hf?.offers.length) return
    const offer = pickOffer(hf.offers)
    if (!offer) return
    let alive = true
    setHfRes((p) => ({ ...p, busy: true }))
    Promise.allSettled([resolveOffer(offer, 'stream', hf.hostifyId), resolveOffer(offer, 'download', hf.hostifyId)]).then(([s, d]) => {
      if (!alive) return
      setHfRes({
        stream: s.status === 'fulfilled' ? { label: 'MovieVerse · Best', url: s.value.url, isHls: s.value.isHls } : undefined,
        download: d.status === 'fulfilled' ? d.value.url : undefined,
        busy: false,
      })
    })
    return () => { alive = false }
  }, [hf])

  const mbStreams: StreamEntry[] = mb.data?.stream?.data?.streams ?? []
  const sources: Source[] = useMemo(() => {
    const out: Source[] = []
    if (hfRes.stream) out.push(hfRes.stream)
    const ranked = [...mbStreams].sort((a, b) => Number(b.resolution ?? b.resolutions ?? 0) - Number(a.resolution ?? a.resolutions ?? 0))
    ranked.forEach((s) => {
      const url = s.url ?? s.streamUrl
      if (url) out.push({ label: `${streamQuality(s)}`, url, isHls: /\.m3u8($|\?)/i.test(url) })
    })
    return out
  }, [hfRes.stream, mbStreams])
  const [dlMsg, setDlMsg] = useState('')
  const [sel, setSel] = useState(0)
  useEffect(() => setSel(0), [hfRes.stream, season, episode])
  const src = sources[sel]

  // player wiring
  const videoRef = useRef<HTMLVideoElement>(null)
  const [buffering, setBuffering] = useState(true)
  const [failed, setFailed] = useState(false)
  const lastSave = useRef(0)
  useEffect(() => {
    const v = videoRef.current
    if (!v || !src) return
    setBuffering(true); setFailed(false)
    let hls: Hls | null = null
    const start = () => {
      const p = getProgress(id)
      if (p && p.season === season && p.episode === episode && p.time > 5) v.currentTime = Math.max(0, p.time - 2)
      if (settings.get().autoplay) v.play().catch(() => {})
    }
    v.addEventListener('loadedmetadata', start, { once: true })
    if (src.isHls && Hls.isSupported()) {
      hls = new Hls()
      hls.loadSource(src.url); hls.attachMedia(v)
      hls.on(Hls.Events.ERROR, (_e, d) => { if (d.fatal) { setFailed(true); hls?.destroy() } })
    } else { v.src = src.url }
    return () => { v.removeEventListener('loadedmetadata', start); hls?.destroy() }
  }, [src?.url])   // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => () => {   // save on leave
    const v = videoRef.current
    if (v && m) saveProgress(m, v.currentTime, v.duration, season, episode)
  }, [m, season, episode])

  const back = (
    <button onClick={() => router.history.back()} aria-label="Back" className="press glass flex h-11 w-11 shrink-0 items-center justify-center rounded-full"><ArrowLeft className="h-5 w-5" /></button>
  )
  if (isLoading) return <div className="px-4 pt-4"><Skeleton className="aspect-video w-full rounded-3xl" /><Skeleton className="mt-5 h-7 w-2/3 rounded-full" /><Skeleton className="mt-3 h-16 w-full" /></div>
  if (error || !data || !m) return <div className="px-4 pt-4">{back}<ErrorBox message="Couldn't load this title." onRetry={() => refetch()} /></div>

  const saved = isSaved(m.subjectId)
  const dl = (url: string, quality: string, size?: number) => {
    startDownload({ url, title: m.title + (isSeries ? ` S${season}E${episode}` : ''), quality, cover: m.cover?.url, size }).then(() => { success(); setDlMsg(`Downloading ${quality}…`); setTimeout(() => setDlMsg(''), 4000) }).catch(() => setDlMsg('Could not start download'))
  }
  const mbDownloads: DownloadEntry[] = mb.data?.downloads?.data?.downloads ?? []
  const noStream = !hfRes.busy && !mb.isLoading && sources.length === 0
  const epCount = Number(seasons.find((s) => s.se === season)?.maxEp ?? 0)

  return (
    <div className="px-4 pb-6 pt-4 md:mx-auto md:max-w-4xl">
      <div className="mb-3 flex items-center gap-3">
        {back}
        <div className="min-w-0 flex-1"><h1 className="truncate font-display text-lg font-extrabold">{m.title}</h1>
          {isSeries && <p className="text-xs text-muted">Season {season} · Episode {episode}</p>}</div>
        <button onClick={() => { const a = toggleSaved(m); if (a) success() }} aria-label="Save" className={cn('press glass flex h-11 w-11 items-center justify-center rounded-full', saved && 'glass-tint')}>
          <Bookmark className={cn('h-5 w-5', saved && 'fill-current')} />
        </button>
      </div>

      <div className="glass relative overflow-hidden rounded-3xl bg-black p-0">
        <video ref={videoRef} controls playsInline poster={m.cover?.url} className="aspect-video w-full bg-black"
          onWaiting={() => setBuffering(true)} onPlaying={() => setBuffering(false)} onCanPlay={() => setBuffering(false)}
          onError={() => setFailed(true)}
          onEnded={() => { if (isSeries && episode < epCount) setEpisode(episode + 1) }}
          onTimeUpdate={(e) => { const v = e.currentTarget; if (Date.now() - lastSave.current > 5000) { lastSave.current = Date.now(); saveProgress(m, v.currentTime, v.duration, season, episode) } }} />
        {(buffering && src && !failed) && <div className="pointer-events-none absolute inset-0 flex items-center justify-center"><Loader2 className="h-9 w-9 animate-spin text-white/90" /></div>}
        {!src && !noStream && <div className="shimmer absolute inset-0 flex items-center justify-center"><p className="relative z-10 text-sm font-semibold text-muted">Finding the best stream…</p></div>}
        {(failed || noStream) && (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-black/70 p-6 text-center">
            <TriangleAlert className="h-7 w-7 text-amber-300" />
            <p className="text-sm font-semibold text-white">{noStream ? 'No stream available for this title yet.' : 'This source failed to play.'}</p>
            {sources.length > 1 && <button onClick={() => setSel((sel + 1) % sources.length)} className="press btn-brand rounded-full px-5 py-2 text-xs font-bold">Try another source</button>}
          </div>
        )}
      </div>

      {sources.length > 1 && (
        <div className="no-scrollbar mt-3 flex gap-2 overflow-x-auto">
          {sources.map((s, i) => <button key={i} onClick={() => setSel(i)} className={cn('press shrink-0 rounded-full px-4 py-2 text-xs font-bold', i === sel ? 'btn-brand' : 'glass')}>{s.label}</button>)}
        </div>
      )}

      {isSeries && (
        <section className="glass mt-4 rounded-3xl p-4">
          <div className="no-scrollbar mb-3 flex gap-2 overflow-x-auto">
            {seasons.map((s) => <button key={s.se} onClick={() => { setSeason(s.se); setEpisode(1) }} className={cn('shrink-0 rounded-full px-4 py-1.5 text-xs font-bold', season === s.se ? 'btn-brand' : 'glass')}>Season {s.se}</button>)}
          </div>
          <div className="grid grid-cols-6 gap-2 sm:grid-cols-10">
            {Array.from({ length: epCount }).map((_, i) => (
              <button key={i} onClick={() => setEpisode(i + 1)} className={cn('press h-10 rounded-xl text-xs font-bold', episode === i + 1 ? 'btn-brand' : 'glass')}>{i + 1}</button>
            ))}
          </div>
        </section>
      )}

      <section className="glass mt-4 rounded-3xl p-5">
        <p className="line-clamp-3 text-sm leading-relaxed text-muted">{m.description}</p>
      </section>

      <section className="mt-5">
        <h2 className="mb-3 font-display text-base font-bold">Downloads</h2>
        <div className="space-y-2">
          {hfRes.download && <button onClick={() => dl(hfRes.download!, 'Best')} className="press glass flex w-full items-center justify-between rounded-2xl px-4 py-3 text-sm font-semibold"><span className="inline-flex items-center gap-2"><Download className="h-4 w-4 text-brand" />Best quality</span><span className="text-xs text-muted">MovieVerse</span></button>}
          {mbDownloads.map((d, i) => (
            <button key={i} onClick={() => dl(d.url, streamQuality(d), Number(d.size) || undefined)} className="press glass flex w-full items-center justify-between rounded-2xl px-4 py-3 text-sm font-semibold">
              <span className="inline-flex items-center gap-2"><Download className="h-4 w-4 text-brand" />{streamQuality(d)}{d.size ? ` · ${fmtSize(d.size)}` : ''}</span>
              <span className="text-xs text-muted">MovieVerse</span>
            </button>
          ))}
          {!hfRes.download && mbDownloads.length === 0 && <p className="text-sm text-muted">{mb.isLoading ? 'Loading…' : 'No downloads available.'}</p>}
        </div>
      </section>
      {dlMsg && (
        <Link to="/saved" search={{ tab: 'downloads' }} className="glass glass-strong enter fixed inset-x-4 bottom-28 z-50 mx-auto flex max-w-sm items-center justify-between rounded-full px-5 py-3 text-sm font-semibold">
          <span className="inline-flex items-center gap-2"><Check className="h-4 w-4 text-ok" />{dlMsg}</span><span className="text-brand">View</span>
        </Link>
      )}
    </div>
  )
}
