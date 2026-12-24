// GZ MovieBox API client — typed, all 12 endpoints.
const BASE = import.meta.env.VITE_MOVIEBOX_BASE ?? 'https://movieboxapi.vercel.app'
const FALLBACK = 'https://movieboxapigz.vercel.app'

export type SubjectType = 'MOVIES' | 'SERIES'

export interface MovieItem {
  subjectId: string
  subjectType: number
  title: string
  description: string
  releaseDate: string
  duration: number
  genre: string
  cover?: { url: string; width?: number; height?: number; avgHueLight?: string; avgHueDark?: string }
  countryName?: string
  imdbRatingValue?: string
  imdbRatingCount?: number
  subtitles?: string
  corner?: string
  detailPath?: string
  staffList?: { name: string; role: string }[]
  seasons?: { se: number; maxEp: number; resolutions?: { resolution: number; epNum: number }[] }[]
}

export interface Star { name: string; role: string }

export interface Details {
  subject: MovieItem
  stars: Star[]
  resource?: { seasons?: MovieItem['seasons']; source?: string; uploadBy?: string }
  metadata?: unknown
}

export interface DownloadEntry {
  format: string
  id: string
  url: string
  streamUrl?: string
  resolution?: number
  resolutions?: string
  size?: string
  duration?: number
  codecName?: string
  vipLocked?: boolean
  source?: string
  host?: string
}

export interface CaptionEntry { id: string; lan: string; lanName: string; url: string }

export interface StreamEntry {
  format: string
  id: string
  url: string
  streamUrl?: string
  resolution?: number
  resolutions?: string
  size?: string
  source?: string
  host?: string
}

export interface HomePage {
  topPickList: MovieItem[]
  homeList: MovieItem[]
  platformList?: { name: string; uploadBy?: string }[]
  operatingList: {
    type: string
    position?: number
    title: string
    subjects: MovieItem[]
    banner?: { items: { id: string; title: string; image: { url: string }; subjectId: string; subjectType: number; subject: MovieItem; detailPath: string }[] }
  }[]
}

interface Envelope<T> { status: string; statusCode: number; creator: string; endpoint: string; data: T }

async function get<T>(path: string, params?: Record<string, string | number | undefined>): Promise<T> {
  const makeUrl = (base: string) => {
    const u = new URL(path, base)
    if (params) for (const [k, v] of Object.entries(params)) if (v !== undefined) u.searchParams.set(k, String(v))
    return u
  }
  const doFetch = async (base: string) => {
    const res = await fetch(makeUrl(base))
    if (!res.ok) throw new Error(`MovieBox API ${res.status}: ${path}`)
    const body = (await res.json()) as Envelope<T>
    if (body.status !== 'success') throw new Error(body.status)
    return body.data
  }
  try {
    return await doFetch(BASE)
  } catch (e) {
    if (BASE === FALLBACK) throw e
    console.warn('[moviebox] primary host failed, retrying mirror', e)
    return doFetch(FALLBACK)
  }
}

/* ── 1. Search ─────────────────────────────────────────── */
export const searchMovies = (query: string, subjectType: SubjectType = 'MOVIES', page = 1, perPage = 24) =>
  get<{ pager: { hasMore: boolean; nextPage: string; page: string; perPage: string; totalCount: string }; items: MovieItem[] }>('/api/search', { query, subjectType, page, perPage })

/* ── 2. Search suggestions (autocomplete) ─────────────── */
export const searchSuggestions = (query: string, perPage = 10) =>
  get<{ items: { type: number; word: string; subject: MovieItem | null }[]; keyword: string }>('/api/search-suggestions', { query, perPage }).then((d) => d.items.filter((i) => i.word).map((i) => i.word))

/* ── 3. Homepage / featured ───────────────────────────── */
export const homepage = () => get<HomePage>('/api/homepage')

/* ── 4. Trending ──────────────────────────────────────── */
export const trending = (perPage = 30) =>
  get<{ subjectList: MovieItem[] }>('/api/trending', { page: 0, perPage })

/* ── 5. Popular searches ──────────────────────────────── */
export const popularSearches = () =>
  get<{ everyoneSearch: { title: string }[] }>('/api/popular-searches').then((d) => d.everyoneSearch.map((x) => x.title))

/* ── 6. Item details ──────────────────────────────────── */
export const itemDetails = (subjectId: string, detailPath?: string) =>
  get<Details>('/api/item-details', { subjectId, detailPath })

/* ── 7. Media (streams + downloads + subtitles) ───────── */
export const media = (subjectId: string, detailPath: string, season = 0, episode = 0) =>
  get<{
    stream: { data: { streams: StreamEntry[]; hls: unknown[]; dash: unknown[] } }
    downloads: { data: { downloads: DownloadEntry[] } }
    subtitles: { data: { captions: CaptionEntry[]; hasResource: boolean; vipLocked: boolean } }
  }>('/api/media', { subjectId, detailPath, season, episode })

/* ── 8. Subtitles only ────────────────────────────────── */
export const subtitles = (subjectId: string, detailPath: string, season = 0, episode = 0) =>
  get<{ data: { captions: CaptionEntry[] } }>('/api/subtitles', { subjectId, detailPath, season, episode })

/* ── 9. Stream (quality-ranked) ───────────────────────── */
export const stream = (subjectId: string, detailPath: string, season = 0, episode = 0, quality?: number) =>
  get<{ code: number; message: string; data: { streams: StreamEntry[] } }>('/api/stream', { subjectId, detailPath, season, episode, quality })

/* ── 10. Recommendations ──────────────────────────────── */
export const recommendations = (subjectId: string, perPage = 12) =>
  get<{ items: MovieItem[] }>('/api/recommendations', { subjectId, page: 1, perPage })

/* ── 11 & 12. Proxy / proxy-download ────────────────────
   The /api/media responses already return same-origin proxy URLs
   (proxy.cinemind.name.ng), so the player uses those directly.
   These helpers exist for raw-target proxying if you have a CDN URL. */
export const proxyUrl = (target: string) => `${BASE}/api/proxy?url=${encodeURIComponent(target)}`
export const proxyDownloadUrl = (target: string, name: string, quality: string) =>
  `${BASE}/api/proxy-download?url=${encodeURIComponent(target)}&name=${encodeURIComponent(name)}&quality=${encodeURIComponent(quality)}`

/* ── helpers ───────────────────────────────────────────── */
export function fmtDuration(sec: number) {
  if (!sec) return null
  const h = Math.floor(sec / 3600)
  const m = Math.round((sec % 3600) / 60)
  return h ? `${h}h ${m}m` : `${m}m`
}
export function fmtSize(bytes: string | number) {
  let n = Number(bytes)
  if (!n) return ''
  const u = ['B', 'KB', 'MB', 'GB', 'TB']
  let i = 0
  while (n >= 1024 && i < u.length - 1) { n /= 1024; i++ }
  return `${n.toFixed(n < 10 && i > 1 ? 1 : 0)} ${u[i]}`
}
/** Normalised quality label for a stream (resolutions "480" | resolution 480 | "auto"). */
export function streamQuality(s: StreamEntry | DownloadEntry) {
  if (s.resolution) return `${s.resolution}p`
  if (s.resolutions && s.resolutions !== 'auto') return `${s.resolutions}`
  return 'auto'
}
/** Best playable stream: prefer highest resolution, then mp4, then first. */
export function pickStream(streams: StreamEntry[]) {
  if (streams.length === 0) return undefined
  return [...streams].sort((a, b) => {
    const ra = Number(a.resolution ?? a.resolutions ?? 0)
    const rb = Number(b.resolution ?? b.resolutions ?? 0)
    if (ra !== rb) return rb - ra
    return (b.format === 'MP4' ? 1 : 0) - (a.format === 'MP4' ? 1 : 0)
  })[0]
}
