import { Capacitor, registerPlugin } from '@capacitor/core'
import { createStore } from './store'
import { fmtSize } from './api'

interface DlPlugin {
  start(o: { url: string; fileName: string }): Promise<{ id: string }>
  status(o: { ids: string[] }): Promise<{ items: { id: string; state: string; downloaded?: number; total?: number; error?: string; uri?: string }[] }>
  cancel(o: { id: string }): Promise<void>
  open(o: { uri: string }): Promise<void>
}
const Native = registerPlugin<DlPlugin>('Downloader')
export const nativeDownloads = Capacitor.isNativePlatform()

export type DlState = 'pending' | 'running' | 'paused' | 'done' | 'failed' | 'missing' | 'cancelled'
export interface Dl {
  id: string; title: string; quality: string; cover?: string; fileName: string
  state: DlState; error?: string; uri?: string; downloaded: number; total: number; speed: number; startedAt: number
}

const store = createStore<{ items: Dl[] }>('mv_downloads_v1', { items: [] })
export const useDownloads = store.use
const last = new Map<string, { bytes: number; t: number }>()

const safe = (s: string) => s.replace(/[^\p{L}\p{N} ._-]+/gu, '').trim().replace(/\s+/g, '_').slice(0, 60) || 'MovieVerse'

export async function startDownload(o: { url: string; title: string; quality: string; cover?: string; size?: number }): Promise<'started' | 'external'> {
  if (!nativeDownloads) { window.open(o.url, '_blank', 'noreferrer'); return 'external' }
  const ext = /\.(mkv|webm|mp4)(\?|$)/i.exec(o.url)?.[1]?.toLowerCase() ?? 'mp4'
  const fileName = `${safe(o.title)}_${safe(o.quality)}_${Date.now().toString(36)}.${ext}`
  const { id } = await Native.start({ url: o.url, fileName })
  store.set((s) => ({ items: [{ id, title: o.title, quality: o.quality, cover: o.cover, fileName, state: 'pending', downloaded: 0, total: o.size ?? 0, speed: 0, startedAt: Date.now() }, ...s.items] }))
  poll()
  return 'started'
}

export const cancelDownload = async (id: string) => { try { await Native.cancel({ id }) } catch { /* ignore */ } removeDownload(id) }
export const removeDownload = (id: string) => store.set((s) => ({ items: s.items.filter((d) => d.id !== id) }))
export const openDownload = (uri: string) => Native.open({ uri })
export const clearDownloads = () => store.set({ items: [] })
export const fmtSpeed = (bps: number) => (bps > 0 ? `${fmtSize(bps)}/s` : '—')

let timer: number | undefined
function active() { return store.get().items.some((d) => d.state === 'pending' || d.state === 'running' || d.state === 'paused') }
export function poll() {
  if (!nativeDownloads || timer) return
  const tickFn = async () => {
    const items = store.get().items.filter((d) => d.state === 'pending' || d.state === 'running' || d.state === 'paused')
    if (items.length === 0) { clearInterval(timer); timer = undefined; return }
    try {
      const { items: st } = await Native.status({ ids: items.map((d) => d.id) })
      const now = Date.now()
      store.set((s) => ({
        items: s.items.map((d) => {
          const u = st.find((x) => x.id === d.id)
          if (!u) return d
          const got = u.downloaded ?? d.downloaded
          const prev = last.get(d.id)
          let speed = d.speed
          if (prev && now > prev.t) { const inst = ((got - prev.bytes) / (now - prev.t)) * 1000; speed = speed ? speed * 0.6 + inst * 0.4 : inst }
          last.set(d.id, { bytes: got, t: now })
          const total = u.total && u.total > 0 ? u.total : d.total
          return { ...d, state: u.state as DlState, error: u.error || undefined, uri: u.uri || d.uri, downloaded: got, total, speed: u.state === 'running' ? Math.max(0, speed) : 0 }
        }),
      }))
    } catch { /* retry next tick */ }
  }
  timer = window.setInterval(tickFn, 600)
  tickFn()
}
if (nativeDownloads && active()) poll()
